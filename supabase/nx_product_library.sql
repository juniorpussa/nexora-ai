-- NEXORA.AI — ETAPA 4 · MINHA BIBLIOTECA (produtos salvos, privados por usuário).
-- ESCOPO: cria SOMENTE a tabela public.nx_product_library (+ índices). Não altera nem lê nenhuma tabela existente
-- (profiles, créditos, pagamentos, tiktok_link_cache, nx_v5_jobs ficam intactas). Não mexe em débito/estorno.
-- SEGURANÇA: RLS ligado e FORÇADO, NENHUMA policy => anon/authenticated não leem nem escrevem; só a service role
-- (Pages Function /api/library) acessa, e a função sempre filtra por user_id do token autenticado no servidor.
-- As imagens (data URLs) ficam APENAS no banco do Supabase — nunca no GitHub e nunca no localStorage/IndexedDB.
-- IDEMPOTENTE: pode ser executado mais de uma vez sem efeito colateral.
begin;

create table if not exists public.nx_product_library (
  id           uuid        primary key default gen_random_uuid(),
  user_id      uuid        not null,                  -- dono do registro (vem do token, nunca do corpo da requisição)
  product_key  text        not null check (char_length(product_key) between 1 and 200),  -- tt:<id do produto> | url:<host/caminho> | img:<hash da foto>
  src_hash     text        check (src_hash is null or char_length(src_hash) <= 80),      -- SHA-256 da foto principal (detecta a mesma foto com link diferente)
  name         text        not null default '' check (char_length(name) <= 160),
  link         text        check (link is null or char_length(link) <= 800),
  data         jsonb       not null default '{}'::jsonb,   -- descrição, macro, ficha técnica, restrições, orientação, perfil
  images       jsonb       not null default '{}'::jsonb,   -- data URLs: original, clean, transparent, side, listing, thumb
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint nx_product_library_user_key unique (user_id, product_key)   -- evita duplicidade do mesmo produto
);

create index if not exists nx_product_library_user_recent on public.nx_product_library (user_id, updated_at desc);

alter table public.nx_product_library enable row level security;
alter table public.nx_product_library force row level security;
revoke all on table public.nx_product_library from anon, authenticated;
grant select, insert, update, delete on table public.nx_product_library to service_role;

commit;

-- VERIFICAÇÃO (cada linha deve dar o resultado indicado):
--   select relrowsecurity, relforcerowsecurity from pg_class where oid = 'public.nx_product_library'::regclass;   -- t | t
--   select count(*) from pg_policies where tablename = 'nx_product_library';                                     -- 0
--   select has_table_privilege('service_role','public.nx_product_library','insert');                              -- t
