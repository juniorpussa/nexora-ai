-- NEXORA.AI — Módulo isolado "🗂️ Minha Biblioteca" (imagens PNG/JPG/WebP e vídeos MP4 gerados pelo usuário).
-- ESCOPO: cria SOMENTE public.user_media_library (+ índices/RLS). Não toca em profiles, créditos, pagamentos
-- nem em tabelas dos motores aprovados (Superprodução, Creative Studio, Checkout).
-- STORAGE: reutiliza o bucket público 'nexora-social-media' (prefixo library/<user_id>/...). Escrita só pelo servidor (service role).
-- IDEMPOTENTE: pode ser executado mais de uma vez.
begin;

create table if not exists public.user_media_library (
  id             uuid        primary key default gen_random_uuid(),
  user_id        uuid        not null,
  media_type     text        not null check (media_type in ('video', 'image')),
  source_module  text,
  title          text,
  file_url       text        not null check (char_length(file_url) <= 2000),
  storage_path   text,
  mime_type      text,
  width          int,
  height         int,
  created_at     timestamptz not null default now()
);

create index        if not exists user_media_library_user_created on public.user_media_library (user_id, created_at desc);
-- sem duplicatas da mesma mídia (mesma file_url) por usuário
create unique index if not exists user_media_library_user_url     on public.user_media_library (user_id, file_url);

alter table public.user_media_library enable row level security;

grant all on table public.user_media_library to service_role, authenticated;

drop policy if exists user_media_library_owner on public.user_media_library;
create policy user_media_library_owner on public.user_media_library
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Bucket público de mídia (já criado pelo módulo Publicar & Agendar; aqui só garante que existe).
insert into storage.buckets (id, name, public) values ('nexora-social-media', 'nexora-social-media', true) on conflict do nothing;
drop policy if exists nexora_social_media_public_read on storage.objects;
create policy nexora_social_media_public_read on storage.objects
  for select to public using (bucket_id = 'nexora-social-media');

commit;
