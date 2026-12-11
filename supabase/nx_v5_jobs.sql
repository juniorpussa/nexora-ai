-- NEXORA.AI V5 — fila persistente de jobs de vídeo (observabilidade + retomada entre dispositivos/recargas).
-- Aplicar no SQL Editor do Supabase. O backend funciona SEM esta tabela (falhas são silenciosas): ela só habilita a retomada de jobs no servidor.
-- NÃO altera débito, estorno nem créditos: apenas registra o job devolvido pela fila fal.ai e o estado informado pelo cliente.
create table if not exists public.nx_v5_jobs (
  user_id      uuid        not null,
  client_run   text        not null,            -- duração|tema|hash do recorte (mesma chave local do navegador)
  step         text        not null,            -- ex.: video_bp:0
  status_url   text,
  response_url text,
  charged      integer     not null default 0,
  regen_token  text,
  video_url    text,
  state        text        not null default 'submitted' check (state in ('submitted','done','failed')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  primary key (user_id, client_run, step)
);
create index if not exists nx_v5_jobs_recent on public.nx_v5_jobs (user_id, updated_at desc);
alter table public.nx_v5_jobs enable row level security;  -- acesso só pela service role (Pages Functions)
