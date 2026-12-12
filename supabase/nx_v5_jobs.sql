-- NEXORA.AI V5 — fila persistente de jobs de vídeo (observabilidade + retomada entre dispositivos/recargas).
-- ESCOPO: cria SOMENTE a tabela public.nx_v5_jobs (+ 1 índice e 1 função de limpeza). Não altera, lê nem apaga nenhuma tabela existente
-- (profiles, créditos, pagamentos, tiktok_link_cache ficam intactas). Não mexe em débito/estorno: o backend só registra e lista jobs.
-- O backend funciona SEM esta tabela (falhas são silenciosas): aplicar é opcional e reversível (ver nx_v5_jobs_rollback.sql).
-- SEGURANÇA: RLS ligado e NENHUMA policy => anon/authenticated não leem nem escrevem; só a service role (Pages Functions) acessa, e o
-- servidor sempre filtra por user_id do usuário autenticado (isolamento entre usuários garantido no backend, nunca por parâmetro do cliente).
-- IDEMPOTENTE: pode ser executado mais de uma vez sem efeito colateral.
begin;

create table if not exists public.nx_v5_jobs (
  user_id      uuid        not null,            -- mesmo tipo de profiles.id; sem FK de propósito (não acoplar ao esquema de auth existente)
  client_run   text        not null check (char_length(client_run) between 1 and 80),   -- duração|tema|hash do recorte
  step         text        not null check (char_length(step) between 1 and 40),         -- ex.: video_bp:0
  status_url   text        check (status_url   is null or char_length(status_url)   <= 600),
  response_url text        check (response_url is null or char_length(response_url) <= 600),
  charged      integer     not null default 0 check (charged between 0 and 100),
  regen_token  text,
  video_url    text        check (video_url is null or char_length(video_url) <= 600),
  state        text        not null default 'submitted' check (state in ('submitted','done','failed','reserved')), -- v8.1: 'reserved' = reserva do controle financeiro em US$ (client_run='usdpool')
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  primary key (user_id, client_run, step)
);

-- v8.1: tabelas criadas ANTES da V8.1 precisam aceitar 'reserved' (idempotente; só altera a regra de estado desta tabela)
alter table public.nx_v5_jobs drop constraint if exists nx_v5_jobs_state_check;
alter table public.nx_v5_jobs add constraint nx_v5_jobs_state_check check (state in ('submitted','done','failed','reserved'));

create index if not exists nx_v5_jobs_recent on public.nx_v5_jobs (user_id, updated_at desc);

alter table public.nx_v5_jobs enable row level security;   -- sem policies: negado por padrão para anon/authenticated
alter table public.nx_v5_jobs force row level security;
revoke all on table public.nx_v5_jobs from anon, authenticated;
-- v8.1: permissões EXPLÍCITAS da service role (sem elas o PostgREST responde 'permission denied' e o controle financeiro bloqueia com HTTP 402). RLS e as revogações acima permanecem.
grant select, insert, update on table public.nx_v5_jobs to service_role;   -- defesa em profundidade (a service role ignora RLS e mantém acesso)

-- limpeza opcional de registros com mais de 7 dias (chame manualmente ou agende via pg_cron/Supabase Scheduled Function)
create or replace function public.nx_v5_jobs_purge() returns integer language sql security invoker as
$$ with d as (delete from public.nx_v5_jobs where updated_at < now() - interval '7 days' and client_run <> 'usdpool' returning 1) /* v8.1: NUNCA apaga o livro-razão do orçamento (usdpool) — apagar renovaria o teto em US$ */ select count(*)::int from d $$;
revoke all on function public.nx_v5_jobs_purge() from public, anon, authenticated;

commit;

-- VERIFICAÇÃO (execute depois, cada linha deve dar o resultado indicado):
--   select has_table_privilege('service_role','public.nx_v5_jobs','select') as pode_ler, has_table_privilege('service_role','public.nx_v5_jobs','insert') as pode_inserir, has_table_privilege('service_role','public.nx_v5_jobs','update') as pode_atualizar;   -- t | t | t
--   TESTE DE GRAVAÇÃO/LEITURA (não deixa rastro): begin; set local role service_role; insert into public.nx_v5_jobs(user_id,client_run,step,state) values ('00000000-0000-0000-0000-000000000000','usdpool','teste','reserved'); update public.nx_v5_jobs set state='failed' where client_run='usdpool' and step='teste'; select state from public.nx_v5_jobs where client_run='usdpool' and step='teste'; rollback;   -- 'failed'
--   select count(*) from public.nx_v5_jobs;                                          -- 0
--   select relrowsecurity, relforcerowsecurity from pg_class where oid = 'public.nx_v5_jobs'::regclass;   -- t | t
--   select count(*) from pg_policies where tablename = 'nx_v5_jobs';                 -- 0 (nenhuma policy = acesso só da service role)
