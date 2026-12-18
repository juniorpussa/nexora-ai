-- NEXORA — preferências de CTA por cliente (contatos e links), no Supabase já existente.
-- Aplicar UMA vez no projeto Supabase (SQL editor). Sem esta tabela, /api/ad-prefs responde 503 PREFS_TABLE_MISSING.
-- Isolamento: cada linha pertence a um usuário; leitura/escrita direta só do próprio dono (RLS).
-- A rota /api/ad-prefs usa a service role SOMENTE após validar o token; o user_id vem do token, nunca do corpo.

create table if not exists public.nx_ad_cta_prefs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint nx_ad_cta_prefs_size check (pg_column_size(data) <= 8192)
);

alter table public.nx_ad_cta_prefs enable row level security;

-- Sem acesso anônimo.
revoke all on public.nx_ad_cta_prefs from anon;
grant select, insert, update, delete on public.nx_ad_cta_prefs to authenticated;
-- A rota /api/ad-prefs acessa a tabela com a service_role (após validar o token do usuário).
-- Sem este GRANT o Supabase responde 42501 "permission denied" (confirmado no Preview).
grant select, insert, update, delete on public.nx_ad_cta_prefs to service_role;

drop policy if exists nx_ad_cta_prefs_select_own on public.nx_ad_cta_prefs;
create policy nx_ad_cta_prefs_select_own on public.nx_ad_cta_prefs
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists nx_ad_cta_prefs_insert_own on public.nx_ad_cta_prefs;
create policy nx_ad_cta_prefs_insert_own on public.nx_ad_cta_prefs
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists nx_ad_cta_prefs_update_own on public.nx_ad_cta_prefs;
create policy nx_ad_cta_prefs_update_own on public.nx_ad_cta_prefs
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists nx_ad_cta_prefs_delete_own on public.nx_ad_cta_prefs;
create policy nx_ad_cta_prefs_delete_own on public.nx_ad_cta_prefs
  for delete to authenticated using (auth.uid() = user_id);

-- Rollback (somente se for necessário remover o recurso):
-- drop table if exists public.nx_ad_cta_prefs;
