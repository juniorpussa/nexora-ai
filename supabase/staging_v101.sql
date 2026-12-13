-- SOMENTE nexora-v101-staging (sslzzblmyiggkyavuxrm). Executar inteiro uma vez.
-- SQL Editor, papel postgres. Requer Auth e Storage nativos do Supabase.
begin;
set local lock_timeout='3s';
set local statement_timeout='45s';
set local search_path=pg_catalog,public;
select pg_advisory_xact_lock(101,101);
do $$
begin
 if exists(select from auth.users) or exists(select from storage.buckets)
 or exists(select from pg_tables where schemaname='public')
 or exists(select from pg_policies where schemaname='storage' and tablename='objects')
 or not (select relrowsecurity from pg_class where oid='storage.objects'::regclass)
 then raise exception 'Inicialização exclusiva para staging vazio com RLS no Storage. Nenhuma alteração aplicada.'; end if;
end $$;

create table public.profiles(
 id uuid primary key references auth.users(id) on delete cascade,
 email text, full_name text, credits integer not null default 4 check(credits>=0),
 plan_name text not null default 'Teste Grátis', is_admin boolean not null default false,
 created_at timestamptz not null default now()
);
create table public.credit_ledger(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 delta integer not null, amount integer, balance_after integer not null check(balance_after>=0),
 task text not null, description text, reference_id text unique,
 created_at timestamptz not null default now()
);
create index ledger_user_time on public.credit_ledger(user_id,created_at desc);
create table public.tiktok_link_cache(
 product_id text primary key,data jsonb not null,updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
alter table public.credit_ledger enable row level security;
alter table public.tiktok_link_cache enable row level security;
revoke all on public.profiles,public.credit_ledger,public.tiktok_link_cache from public,anon,authenticated,service_role;
grant usage on schema public to authenticated,service_role;
grant select,insert,update on public.profiles,public.tiktok_link_cache to service_role;
grant select,insert on public.credit_ledger to service_role;
grant select on public.profiles,public.credit_ledger to authenticated;
create policy profile_self on public.profiles for select to authenticated using(id=(select auth.uid()));
create policy ledger_self on public.credit_ledger for select to authenticated using(user_id=(select auth.uid()));

-- Compatibilidade com registros antigos enviados com amount ou delta.
create function public.nx_ledger_fields() returns trigger language plpgsql set search_path='' as $$
begin
 new.delta:=coalesce(new.delta,new.amount);
 new.amount:=coalesce(new.amount,new.delta);
 if new.delta<>new.amount then raise exception 'Valores divergentes'; end if;
 if new.balance_after is null then
   select credits into strict new.balance_after from public.profiles where id=new.user_id;
 end if;
 return new;
end $$;
revoke all on function public.nx_ledger_fields() from public,anon,authenticated;
create trigger nx_ledger_fields before insert on public.credit_ledger for each row execute function public.nx_ledger_fields();

create function public.nx_credit_change(p_user_id uuid,p_delta integer,p_task text,p_description text,p_reference_id text)
returns table(ok boolean,new_balance integer) language plpgsql security invoker set search_path='' as $$
declare bal integer; prior public.credit_ledger%rowtype;
begin
 if p_delta is null or p_delta=0 or nullif(btrim(p_reference_id),'') is null then raise exception 'Movimento inválido'; end if;
 select credits into strict bal from public.profiles where id=p_user_id for update;
 select * into prior from public.credit_ledger where reference_id=p_reference_id;
 if found then
   if prior.user_id<>p_user_id or prior.delta<>p_delta or prior.task is distinct from p_task then
     raise exception 'Referência incompatível';
   end if;
   return query select true,prior.balance_after;
   return;
 end if;
 if bal+p_delta<0 then return query select false,bal; return; end if;
 update public.profiles set credits=bal+p_delta where id=p_user_id;
 insert into public.credit_ledger(user_id,delta,balance_after,task,description,reference_id)
 values(p_user_id,p_delta,bal+p_delta,p_task,p_description,p_reference_id);
 return query select true,bal+p_delta;
end $$;
create function public.add_credits(p_user_id uuid,p_amount integer,p_task text,p_description text,p_reference_id text)
returns table(ok boolean,new_balance integer) language plpgsql security invoker set search_path='' as $$
begin
 if p_amount<0 and p_task is distinct from 'admin_adjust' then raise exception 'Valor inválido'; end if;
 return query select * from public.nx_credit_change(p_user_id,p_amount,p_task,p_description,p_reference_id);
end $$;
create function public.deduct_credits(p_user_id uuid,p_amount integer,p_task text,p_description text,p_reference_id text)
returns table(ok boolean,new_balance integer) language plpgsql security invoker set search_path='' as $$
begin
 if p_amount<=0 then raise exception 'Valor inválido'; end if;
 return query select * from public.nx_credit_change(p_user_id,-p_amount,p_task,p_description,p_reference_id);
end $$;
revoke all on function public.add_credits(uuid,integer,text,text,text) from public,anon,authenticated;
grant execute on function public.add_credits(uuid,integer,text,text,text) to service_role;
revoke all on function public.deduct_credits(uuid,integer,text,text,text) from public,anon,authenticated;
grant execute on function public.deduct_credits(uuid,integer,text,text,text) to service_role;
revoke all on function public.nx_credit_change(uuid,integer,text,text,text) from public,anon,authenticated;
grant execute on function public.nx_credit_change(uuid,integer,text,text,text) to service_role;


create table if not exists public.nx_v5_jobs (
  user_id      uuid        not null,            -- mesmo tipo de profiles.id; sem FK de propósito (não acoplar ao esquema de auth existente)
  client_run   text        not null check (char_length(client_run) between 1 and 80),   -- duração|tema|hash do recorte
  step         text        not null check (char_length(step) between 1 and 40),         -- ex.: video_bp:0
  status_url   text        check (status_url   is null or char_length(status_url)   <= 600),
  response_url text        check (response_url is null or char_length(response_url) <= 600),
  charged      integer     not null default 0 check (charged between 0 and 100),
  regen_token  text,
  video_url    text        check (video_url is null or char_length(video_url) <= 600),
  state        text        not null default 'submitted' check (state in ('submitted','done','failed','reserved')), -- v8.1: 'reserved' = reserva do controle financeiro em US$ (client_run='usdpool')
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  primary key (user_id, client_run, step)
);

create index if not exists nx_v5_jobs_recent on public.nx_v5_jobs (user_id, updated_at desc);

alter table public.nx_v5_jobs enable row level security;   -- sem policies: negado por padrão para anon/authenticated
alter table public.nx_v5_jobs force row level security;
revoke all on table public.nx_v5_jobs from anon, authenticated;
-- v8.1: permissões EXPLÍCITAS da service role (sem elas o PostgREST responde 'permission denied' e o controle financeiro bloqueia com HTTP 402). RLS e as revogações acima permanecem.
grant select, insert, update on table public.nx_v5_jobs to service_role;   -- defesa em profundidade (a service role ignora RLS e mantém acesso)

-- limpeza opcional de registros com mais de 7 dias (chame manualmente ou agende via pg_cron/Supabase Scheduled Function)
create function public.nx_v5_jobs_purge() returns integer language sql security invoker as
$$ with d as (delete from public.nx_v5_jobs where updated_at < now() - interval '7 days' and client_run <> 'usdpool' returning 1) /* v8.1: NUNCA apaga o livro-razão do orçamento (usdpool) — apagar renovaria o teto em US$ */ select count(*)::int from d $$;
revoke all on function public.nx_v5_jobs_purge() from public, anon, authenticated;


-- Biblioteca em nx-private/<uid>/products/*.json e fila de renderização

create table if not exists public.nx_submissions(
 user_id uuid references auth.users on delete cascade,
 run text, step text, salt int, result jsonb, created_at timestamptz default now(),
 primary key(user_id,run,step,salt)
);
alter table public.nx_submissions enable row level security;
revoke all on public.nx_submissions from anon,authenticated,public;
grant select,insert,update,delete on public.nx_submissions to service_role;
insert into storage.buckets(id,name,public,file_size_limit)
 values ('nx-private','nx-private',false,52428800) on conflict(id) do nothing;
create policy nx_private_read on storage.objects for select to authenticated
 using(bucket_id='nx-private' and (storage.foldername(name))[1]=auth.uid()::text);
create policy nx_private_insert on storage.objects for insert to authenticated
 with check(bucket_id='nx-private' and (storage.foldername(name))[1]=auth.uid()::text
 and (storage.foldername(name))[2] in ('products','input'));

create table public.nx_renders(
 id uuid primary key, user_id uuid not null default auth.uid() references auth.users on delete cascade,
 state text not null default 'queued' check(state in ('queued','running','done','failed')),
 created_at timestamptz not null default now(), lease_until timestamptz,
 attempts int not null default 0, elapsed_ms int, finished_at timestamptz
);
alter table public.nx_renders enable row level security;
revoke all on public.nx_renders from public,anon,authenticated;
grant select,insert(id) on public.nx_renders to authenticated;
grant all on public.nx_renders to service_role;
create policy nx_render_self on public.nx_renders for select to authenticated using(user_id=auth.uid());
create policy nx_render_submit on public.nx_renders for insert to authenticated with check(user_id=auth.uid());
create index nx_queue on public.nx_renders(created_at) where state in ('queued','running');
create function public.nx_claim_render() returns setof public.nx_renders language sql as $$
 update public.nx_renders set state='failed', finished_at=now()
 where state='running' and lease_until<now() and attempts>=3;
 update public.nx_renders set state='running', attempts=attempts+1, lease_until=now()+interval '15 minutes'
 where id=(select id from public.nx_renders where state='queued' or (state='running' and lease_until<now() and attempts<3)
 order by created_at limit 1 for update skip locked) returning *;
$$;
revoke execute on function public.nx_claim_render() from public,anon,authenticated;
grant execute on function public.nx_claim_render() to service_role;

revoke all on public.nx_v5_jobs from public,anon,authenticated;
revoke execute on function public.nx_v5_jobs_purge() from service_role;
alter function public.nx_claim_render() set search_path='';
alter function public.nx_v5_jobs_purge() set search_path='';
create index nx_renders_owner_time on public.nx_renders(user_id,created_at desc);
do $$
begin
 if (select count(*) from pg_class where relnamespace='public'::regnamespace and relrowsecurity
 and relname in ('profiles','credit_ledger','tiktok_link_cache','nx_v5_jobs','nx_submissions','nx_renders'))<>6
 or not exists(select from storage.buckets where id='nx-private' and public is false)
 or has_function_privilege('authenticated','public.nx_claim_render()','execute')
 or not has_function_privilege('service_role','public.nx_claim_render()','execute')
 or has_table_privilege('authenticated','public.profiles','update')
 then raise exception 'Falha ao verificar permissões'; end if;
end $$;
notify pgrst,'reload schema';
commit;
select 'V10.1 staging OK' as resultado;
