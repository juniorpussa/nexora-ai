-- NEXORA CREATIVE STUDIO V1.0 — livro-razão de orçamento das chamadas pagas (imagens, recorte, Vision AI).
-- Acesso SOMENTE pelo service role (functions/api/creative-studio.js). RLS ativo e sem policy ⇒ o navegador não lê nem grava.
-- Reserva (status 'reserved') ANTES do envio; 'done' com custo real/estimado; 'failed' mantém o estimado (conservador).
-- Idempotência: (user_id, step_key) único ⇒ o mesmo passo nunca gera duas cobranças.
create table if not exists public.nx_studio_ledger (
  id          uuid        primary key default gen_random_uuid(),
  user_id     uuid        not null,
  run_id      text        not null check (char_length(run_id) between 8 and 64),
  step_key    text        not null check (char_length(step_key) between 8 and 64),
  kind        text        not null check (kind in ('backdrop','cutout','vision')),
  model       text        not null check (char_length(model) <= 120),
  usd_est     numeric(10,4) not null check (usd_est >= 0),
  usd_actual  numeric(10,4) check (usd_actual is null or usd_actual >= 0),
  status      text        not null check (status in ('reserved','done','failed','void')),
  created_at  timestamptz not null default now(),
  constraint nx_studio_ledger_step_key unique (user_id, step_key)
);
create index if not exists nx_studio_ledger_run on public.nx_studio_ledger (user_id, run_id);
alter table public.nx_studio_ledger enable row level security;
revoke all on public.nx_studio_ledger from anon, authenticated;
-- Privilégio do service role (rota do servidor). Idempotente; necessário mesmo com a tabela já criada.
grant select, insert, update, delete on public.nx_studio_ledger to service_role;
