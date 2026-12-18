-- NEXORA CREATIVE STUDIO V9.1 — histórico PERMANENTE de criações por usuário e produto (antirrepetição transacional).
-- NÃO APLICADA. Aplicar somente com autorização explícita, primeiro no STAGING (projeto de homologação), nunca no de produção.
-- Acesso SOMENTE pelo service role (functions/api/creative-studio.js). RLS ativo e sem policy: o navegador não lê nem grava.
-- Transação: a linha é inserida com status 'reservado' ANTES do envio ao fornecedor. As restrições UNIQUE abaixo impedem que duas
-- gerações simultâneas gravem o mesmo cenário, pose ou família de ângulo para o mesmo produto (violação ⇒ 409, nada é cobrado).
create table if not exists public.nx_studio_history (
  id            uuid        primary key default gen_random_uuid(),
  user_id       uuid        not null,
  product_sig   text        not null check (char_length(product_sig) between 8 and 128),
  run_id        text        check (run_id is null or char_length(run_id) between 8 and 64),
  step_key      text        not null check (char_length(step_key) between 8 and 64),
  scene_id      text        not null check (char_length(scene_id) <= 80),
  pose_id       text        not null check (char_length(pose_id) <= 80),
  angle_family  text        not null check (char_length(angle_family) <= 40),
  is_person     boolean     not null default false,
  scene_cat     text        not null check (char_length(scene_cat) <= 40),
  framing       text        check (framing is null or char_length(framing) <= 40),
  command_ids   text[]      not null default '{}',
  status        text        not null default 'reservado' check (status in ('reservado','concluido','liberado')),
  verdict       text        not null default 'pendente' check (verdict in ('pendente','reprovada','atencao','sem_pendencias_tecnicas','aprovada_humana')),
  created_at    timestamptz not null default now(),
  constraint nx_studio_history_step unique (user_id, step_key),
  constraint nx_studio_history_scene unique (user_id, product_sig, scene_id),
  constraint nx_studio_history_pose unique (user_id, product_sig, pose_id)
);
-- ângulo: uma família de ângulo por produto (poses com pessoa são exceção: o contexto de uso já é controlado pelo cenário)
create unique index if not exists nx_studio_history_angle on public.nx_studio_history (user_id, product_sig, angle_family) where not is_person;
create index if not exists nx_studio_history_product on public.nx_studio_history (user_id, product_sig, created_at desc);
alter table public.nx_studio_history enable row level security;
revoke all on public.nx_studio_history from anon, authenticated;
grant select, insert, update, delete on public.nx_studio_history to service_role;
