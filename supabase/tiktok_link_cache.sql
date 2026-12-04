-- Cache dos dados de links do TikTok Shop por product_id (rodar 1x no SQL Editor do Supabase)
create table if not exists public.tiktok_link_cache (
  product_id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.tiktok_link_cache enable row level security;
-- Sem policies: só a service role (Cloudflare Function) lê/escreve; clientes anon/authenticated não têm acesso.
