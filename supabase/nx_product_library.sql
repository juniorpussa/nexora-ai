-- NEXORA.AI — MINHA BIBLIOTECA v3 (produtos salvos, privados por usuário). NÃO APLICADO EM PRODUÇÃO: aplicar manualmente no SQL Editor.
-- ESCOPO: tabelas nx_product_library (metadados e referências), nx_library_reservations (reservas de cota em voo),
-- nx_library_quota (override opcional) e funções atômicas de cota/commit. As IMAGENS ficam no bucket privado (nx_library_storage.sql).
-- SEGURANÇA: RLS ligado e FORÇADO, sem policies. Só a service role (rota /api/library) acessa, sempre com user_id do token.
-- Idempotente (create if not exists / create or replace).
begin;

create table if not exists public.nx_product_library (
  id           uuid        primary key default gen_random_uuid(),
  user_id      uuid        not null,
  platform     text        not null default 'manual' check (platform in ('tiktok','shopee','mercadolivre','other','manual')),
  external_id  text        check (external_id is null or char_length(external_id) <= 80),
  product_key  text        not null check (char_length(product_key) between 1 and 200),
  name         text        not null default '' check (char_length(name) <= 160),
  link         text        check (link is null or char_length(link) <= 800),
  data         jsonb       not null default '{}'::jsonb,
  images       jsonb       not null default '{}'::jsonb,    -- REFERÊNCIAS { tipo: {path, mime, bytes, w, h, alpha, sha256} }
  gallery      jsonb       not null default '[]'::jsonb,    -- REFERÊNCIAS da galeria remota
  bytes        bigint      not null default 0 check (bytes >= 0),
  status       text        not null default 'active' check (status in ('active','deleting')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint nx_product_library_user_key unique (user_id, product_key)
);
create index if not exists nx_product_library_user_recent on public.nx_product_library (user_id, updated_at desc, id desc);

create table if not exists public.nx_library_reservations (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null,
  bytes      bigint      not null check (bytes > 0),
  created_at timestamptz not null default now()
);
create index if not exists nx_library_reservations_user on public.nx_library_reservations (user_id);

create table if not exists public.nx_library_quota (
  user_id    uuid        primary key,
  max_bytes  bigint      not null check (max_bytes > 0),
  updated_at timestamptz not null default now()
);

alter table public.nx_product_library enable row level security;
alter table public.nx_product_library force row level security;
alter table public.nx_library_reservations enable row level security;
alter table public.nx_library_reservations force row level security;
alter table public.nx_library_quota enable row level security;
alter table public.nx_library_quota force row level security;
revoke all on table public.nx_product_library, public.nx_library_reservations, public.nx_library_quota from anon, authenticated;
grant select, insert, update, delete on table public.nx_product_library, public.nx_library_reservations, public.nx_library_quota to service_role;

-- Uso total do usuário: registros (todos os status, pois os arquivos ainda existem) + reservas em voo não expiradas.
create or replace function public.nx_library_usage(p_user uuid, p_ttl_seconds int default 900)
returns bigint language sql stable security invoker set search_path = public as $$
  select coalesce((select sum(bytes) from public.nx_product_library where user_id = p_user), 0)
       + coalesce((select sum(bytes) from public.nx_library_reservations where user_id = p_user and created_at > now() - make_interval(secs => p_ttl_seconds)), 0)
$$;

-- RESERVA ATÔMICA DE COTA: trava consultiva por usuário dentro da transação; checa uso + reservas + bytes novos <= limite.
-- Devolve o id da reserva, ou NULL se ultrapassar a cota (nada é gravado). p_exclude = registro que está sendo substituído.
create or replace function public.nx_library_reserve(p_user uuid, p_bytes bigint, p_limit bigint, p_exclude uuid default null, p_ttl_seconds int default 900)
returns uuid language plpgsql security invoker set search_path = public as $$
declare v_used bigint; v_res uuid;
begin
  if p_bytes is null or p_bytes <= 0 or p_limit is null or p_limit <= 0 then return null; end if;
  perform pg_advisory_xact_lock(hashtextextended('nx_library:' || p_user::text, 0));
  delete from public.nx_library_reservations where user_id = p_user and created_at <= now() - make_interval(secs => p_ttl_seconds);
  select coalesce((select sum(bytes) from public.nx_product_library where user_id = p_user and (p_exclude is null or id <> p_exclude)), 0)
       + coalesce((select sum(bytes) from public.nx_library_reservations where user_id = p_user), 0)
    into v_used;
  if v_used + p_bytes > p_limit then return null; end if;
  insert into public.nx_library_reservations (user_id, bytes) values (p_user, p_bytes) returning id into v_res;
  return v_res;
end $$;

-- LIBERA uma reserva que não virou registro (falha de upload ou de gravação).
create or replace function public.nx_library_release(p_user uuid, p_res uuid)
returns boolean language plpgsql security invoker set search_path = public as $$
declare n int;
begin
  perform pg_advisory_xact_lock(hashtextextended('nx_library:' || p_user::text, 0));
  delete from public.nx_library_reservations where id = p_res and user_id = p_user;
  get diagnostics n = row_count;
  return n > 0;
end $$;

-- COMMIT ATÔMICO: grava (insert ou update do registro indicado) e consome a reserva NA MESMA TRANSAÇÃO.
-- Se a reserva não existir mais (expirou), nada é gravado e a função falha com RESERVATION_LOST.
create or replace function public.nx_library_commit(p_user uuid, p_res uuid, p_row jsonb)
returns jsonb language plpgsql security invoker set search_path = public as $$
declare v_id uuid; v_exists boolean; v_action text;
begin
  perform pg_advisory_xact_lock(hashtextextended('nx_library:' || p_user::text, 0));
  if not exists (select 1 from public.nx_library_reservations where id = p_res and user_id = p_user) then
    raise exception 'RESERVATION_LOST' using errcode = 'P0001';
  end if;
  v_id := (p_row->>'id')::uuid;
  select exists (select 1 from public.nx_product_library where id = v_id and user_id = p_user) into v_exists;
  if v_exists then
    update public.nx_product_library set
      platform = p_row->>'platform', external_id = p_row->>'external_id', product_key = p_row->>'product_key',
      name = p_row->>'name', link = p_row->>'link', data = (p_row->'data'), images = (p_row->'images'),
      gallery = (p_row->'gallery'), bytes = (p_row->>'bytes')::bigint, status = 'active', updated_at = now()
    where id = v_id and user_id = p_user;
    v_action := 'updated';
  else
    insert into public.nx_product_library (id, user_id, platform, external_id, product_key, name, link, data, images, gallery, bytes, status)
    values (v_id, p_user, p_row->>'platform', p_row->>'external_id', p_row->>'product_key', p_row->>'name', p_row->>'link',
            coalesce(p_row->'data', '{}'::jsonb), coalesce(p_row->'images', '{}'::jsonb), coalesce(p_row->'gallery', '[]'::jsonb),
            (p_row->>'bytes')::bigint, 'active');
    v_action := 'created';
  end if;
  delete from public.nx_library_reservations where id = p_res and user_id = p_user;
  return jsonb_build_object('id', v_id, 'action', v_action);
end $$;

revoke all on function public.nx_library_usage(uuid, int), public.nx_library_reserve(uuid, bigint, bigint, uuid, int),
  public.nx_library_release(uuid, uuid), public.nx_library_commit(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.nx_library_usage(uuid, int), public.nx_library_reserve(uuid, bigint, bigint, uuid, int),
  public.nx_library_release(uuid, uuid), public.nx_library_commit(uuid, uuid, jsonb) to service_role;

commit;

-- VERIFICAÇÃO (esperado): relrowsecurity e relforcerowsecurity = t em todas as tabelas; 0 policies.
