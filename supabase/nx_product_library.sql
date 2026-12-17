-- NEXORA.AI — MINHA BIBLIOTECA v2 (produtos salvos, privados por usuário). NÃO APLICADO EM PRODUÇÃO: aplicar manualmente no SQL Editor.
-- ESCOPO: cria public.nx_product_library (metadados e referências) e public.nx_library_quota (override opcional de cota).
-- As IMAGENS NÃO ficam aqui: ficam no bucket privado "nx-library-private" (ver nx_library_storage.sql). Nenhum base64 no banco.
-- SEGURANÇA: RLS ligado e FORÇADO, SEM policies => anon/authenticated não leem nem escrevem; só a service role (rota /api/library)
-- acessa, sempre filtrando por user_id do token. Idempotente.
begin;

create table if not exists public.nx_product_library (
  id           uuid        primary key default gen_random_uuid(),
  user_id      uuid        not null,
  platform     text        not null default 'manual' check (platform in ('tiktok','shopee','mercadolivre','other','manual')),
  external_id  text        check (external_id is null or char_length(external_id) <= 80),   -- ID original do produto na plataforma
  product_key  text        not null check (char_length(product_key) between 1 and 200),    -- plataforma:ID | link:host/caminho | manual:<uuid>
  name         text        not null default '' check (char_length(name) <= 160),
  link         text        check (link is null or char_length(link) <= 800),
  data         jsonb       not null default '{}'::jsonb,   -- descrição, macro, ficha técnica, restrições, orientação, perfil
  images       jsonb       not null default '{}'::jsonb,   -- REFERÊNCIAS: { tipo: {path, mime, bytes, w, h, alpha, sha256} }
  gallery      jsonb       not null default '[]'::jsonb,   -- REFERÊNCIAS da galeria remota: [{path, mime, bytes, w, h, sha256, host, sourceUrl}]
  bytes        bigint      not null default 0 check (bytes >= 0),                          -- total armazenado (para a cota)
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint nx_product_library_user_key unique (user_id, product_key)
);

create index if not exists nx_product_library_user_recent on public.nx_product_library (user_id, updated_at desc);

alter table public.nx_product_library enable row level security;
alter table public.nx_product_library force row level security;
revoke all on table public.nx_product_library from anon, authenticated;
grant select, insert, update, delete on table public.nx_product_library to service_role;

create table if not exists public.nx_library_quota (
  user_id    uuid        primary key,
  max_bytes  bigint      not null check (max_bytes > 0),   -- override por usuário; sem linha = NX_LIBRARY_QUOTA_MB (padrão 300 MB)
  updated_at timestamptz not null default now()
);
alter table public.nx_library_quota enable row level security;
alter table public.nx_library_quota force row level security;
revoke all on table public.nx_library_quota from anon, authenticated;
grant select, insert, update, delete on table public.nx_library_quota to service_role;

commit;

-- VERIFICAÇÃO (resultado esperado):
--   select relrowsecurity, relforcerowsecurity from pg_class where oid = 'public.nx_product_library'::regclass;   -- t | t
--   select count(*) from pg_policies where tablename in ('nx_product_library','nx_library_quota');                 -- 0
