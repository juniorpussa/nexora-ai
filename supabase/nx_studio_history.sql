-- NEXORA CREATIVE STUDIO V9 — histórico PERMANENTE de criações por usuário e produto (antirrepetição).
-- PREPARADA, NÃO APLICADA. Só aplicar após aprovação explícita do proprietário e em staging antes de produção.
-- Acesso SOMENTE pelo service role (futura leitura/gravação em functions/api/creative-studio.js). RLS ativo e sem policy.
-- Guarda cenário, pose, família de ângulo, categoria de contexto e comandos: a regra de não repetição é aplicada no servidor
-- antes de qualquer cobrança (409 CENARIO_REPETIDO / POSICAO_REPETIDA / ANGULO_REPETIDO).
create table if not exists public.nx_studio_history (
  id            uuid        primary key default gen_random_uuid(),
  user_id       uuid        not null,
  product_sig   text        not null check (char_length(product_sig) between 8 and 128),
  run_id        text        check (run_id is null or char_length(run_id) between 8 and 64),
  scene_id      text        not null check (char_length(scene_id) <= 80),
  pose_id       text        not null check (char_length(pose_id) <= 80),
  angle_family  text        not null check (char_length(angle_family) <= 40),
  scene_cat     text        not null check (char_length(scene_cat) <= 40),
  command_ids   text[]      not null default '{}',
  verdict       text        not null default 'pendente' check (verdict in ('pendente','reprovada','atencao','sem_pendencias_tecnicas','aprovada_humana')),
  created_at    timestamptz not null default now()
);
create index if not exists nx_studio_history_product on public.nx_studio_history (user_id, product_sig, created_at desc);
alter table public.nx_studio_history enable row level security;
revoke all on public.nx_studio_history from anon, authenticated;
grant select, insert, update, delete on public.nx_studio_history to service_role;
