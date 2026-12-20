-- NEXORA.AI — Módulo isolado "Publicar & Agendar" (YouTube, Instagram, Facebook, TikTok).
-- ESCOPO: cria SOMENTE public.social_connections e public.scheduled_posts (+ índices). Não toca em profiles, créditos,
-- pagamentos nem em nenhuma tabela dos motores aprovados.
-- SEGURANÇA: RLS ligado com isolamento por dono (auth.uid() = user_id). Tokens OAuth NUNCA são legíveis pelo navegador:
-- o papel authenticated só enxerga colunas não sensíveis de social_connections; escrita (conectar, publicar, status)
-- acontece exclusivamente pelas Pages Functions com a service role, que sempre filtram pelo user_id autenticado.
-- IDEMPOTENTE: pode ser executado mais de uma vez.
begin;

create table if not exists public.social_connections (
  id            uuid        primary key default gen_random_uuid(),
  user_id       uuid        not null,
  platform      text        not null check (platform in ('youtube','instagram','facebook','tiktok')),
  account_name  text,
  account_id    text,
  access_token  text,
  refresh_token text,
  expires_at    timestamptz,
  status        text        not null default 'connected' check (status in ('connected','expired','revoked')),
  updated_at    timestamptz not null default now(),
  unique (user_id, platform)
);

create table if not exists public.scheduled_posts (
  id               uuid        primary key default gen_random_uuid(),
  user_id          uuid        not null,
  platform         text        not null check (platform in ('youtube','instagram','facebook','tiktok')),
  media_type       text        not null check (media_type in ('video','image')),
  media_url        text        check (media_url is null or char_length(media_url) <= 2000),
  caption          text        not null default '' check (char_length(caption) <= 5000),
  hashtags         text[]      not null default '{}',
  scheduled_for    timestamptz,
  status           text        not null default 'pending' check (status in ('pending','published','failed','ready_manual')),
  external_post_id text,
  error_message    text,
  claimed_at       timestamptz,          -- reivindicação atômica pelo cron (evita publicação dupla)
  created_at       timestamptz not null default now()
);

-- SEO completo (Título SEO + Palavras-chave); idempotente para bancos já criados.
alter table public.scheduled_posts add column if not exists title    text check (title is null or char_length(title) <= 150);
alter table public.scheduled_posts add column if not exists keywords text[] not null default '{}';

create index if not exists scheduled_posts_due  on public.scheduled_posts (scheduled_for) where status = 'pending';
create index if not exists scheduled_posts_user on public.scheduled_posts (user_id, created_at desc);

alter table public.social_connections enable row level security;
alter table public.scheduled_posts    enable row level security;

-- social_connections: dono só LÊ colunas não sensíveis; sem insert/update/delete pelo cliente.
revoke all on table public.social_connections from anon, authenticated;
grant select (id, user_id, platform, account_name, account_id, expires_at, status, updated_at)
  on public.social_connections to authenticated;
drop policy if exists social_connections_owner_select on public.social_connections;
create policy social_connections_owner_select on public.social_connections
  for select to authenticated using (auth.uid() = user_id);

-- scheduled_posts: dono lê e cancela (delete) os próprios; criação/atualização só pelo servidor.
revoke all on table public.scheduled_posts from anon, authenticated;
grant select, delete on public.scheduled_posts to authenticated;
drop policy if exists scheduled_posts_owner_select on public.scheduled_posts;
create policy scheduled_posts_owner_select on public.scheduled_posts
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists scheduled_posts_owner_delete on public.scheduled_posts;
create policy scheduled_posts_owner_delete on public.scheduled_posts
  for delete to authenticated using (auth.uid() = user_id);

-- Servidor (service role) precisa de acesso total; garante mesmo se os privilégios padrão do projeto foram alterados.
grant all on table public.social_connections to service_role;
grant all on table public.scheduled_posts    to service_role;

-- Bucket público para mídia local enviada pelo módulo (Instagram/TikTok/Facebook precisam baixar por https).
-- Escrita somente via service role (servidor); leitura pública.
insert into storage.buckets (id, name, public) values ('nexora-social-media', 'nexora-social-media', true) on conflict do nothing;
drop policy if exists nexora_social_media_public_read on storage.objects;
create policy nexora_social_media_public_read on storage.objects
  for select to public using (bucket_id = 'nexora-social-media');

commit;
