-- NEXORA.AI — Etapa 2: fila de jobs do vídeo gerado a partir do PNG + prompt oculto (piloto 8 s).
-- ESCOPO: cria SOMENTE public.nx_hidden_jobs (+ índices). Não altera nenhuma tabela existente (profiles, créditos, nx_v5_jobs…).
-- SEGURANÇA (mesmo padrão de nx_v5_jobs): RLS ligado e FORÇADO, NENHUMA policy => anon/authenticated não leem nem escrevem; só a service role (Pages Functions).
-- O prompt oculto fica SOMENTE aqui (servidor); nunca é devolvido ao cliente.
-- IDEMPOTENTE e reversível (nx_hidden_jobs_rollback.sql). O backend só roda com HIDDEN_VIDEO_ENABLED=1 e a tabela aplicada.
begin;

create table if not exists public.nx_hidden_jobs (
  id            uuid        primary key default gen_random_uuid(),
  user_id       uuid        not null,
  state         text        not null default 'queued' check (state in ('queued','running','done','failed')),
  duration_sec  integer     not null check (duration_sec between 3 and 30),
  credits       integer     not null default 0 check (credits between 0 and 1000),   -- valor a cobrar (definido no servidor)
  charged       integer     not null default 0 check (charged between 0 and 1000),   -- valor efetivamente debitado
  refunded      boolean     not null default false,                                  -- estorno feito (uma única vez)
  provider      text        not null default 'gemini-omni',
  model         text,
  provider_ref  text        check (provider_ref is null or char_length(provider_ref) <= 300),  -- id da interação no fornecedor
  prompt        text        check (prompt is null or char_length(prompt) <= 12000),            -- OCULTO: nunca enviado ao cliente
  meta          jsonb,
  error_code    text        check (error_code is null or char_length(error_code) <= 60),
  error_msg     text        check (error_msg is null or char_length(error_msg) <= 400),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  finished_at   timestamptz
);

-- no máximo 1 job ATIVO por usuário (barra duplo clique/cobrança duplicada); conflito => 409 no servidor
create unique index if not exists nx_hidden_jobs_one_active on public.nx_hidden_jobs (user_id) where state in ('queued','running');
create index if not exists nx_hidden_jobs_recent on public.nx_hidden_jobs (user_id, created_at desc);

alter table public.nx_hidden_jobs enable row level security;   -- sem policies: negado por padrão para anon/authenticated
alter table public.nx_hidden_jobs force row level security;
revoke all on table public.nx_hidden_jobs from anon, authenticated;
grant select, insert, update on table public.nx_hidden_jobs to service_role;

-- limpeza opcional (chame manualmente ou agende): jobs finalizados há mais de 14 dias
create or replace function public.nx_hidden_jobs_purge() returns integer language sql security invoker as
$$ with d as (delete from public.nx_hidden_jobs where updated_at < now() - interval '14 days' and state in ('done','failed') returning 1) select count(*)::int from d $$;
revoke all on function public.nx_hidden_jobs_purge() from public, anon, authenticated;

commit;
