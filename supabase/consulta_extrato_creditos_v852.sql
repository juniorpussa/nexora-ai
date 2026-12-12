-- NEXORA v8.5.2 — auditoria do débito de 30 créditos (3351 → 3321). SOMENTE LEITURA. Rode no SQL Editor do Supabase.
-- Hipótese a verificar (sem presumir duplicidade): custo dos 8 clipes concluídos = 5 (b1) + 5×3 (b2) + 3 (bp) + 3 (b3) − o que faltou; + 1 (remove_bg da higienização) + 1 (TTS) + ângulos/cenas de 1 crédito.
-- 1) Linha a linha das últimas 12 h (ajuste o intervalo): compare 'task'/'description' com os passos.
select created_at, delta, balance_after, task, description from public.credit_ledger where created_at > now() - interval '12 hours' order by created_at;
-- 2) Soma por tarefa (um mesmo passo aparecendo 2× com a mesma descrição indica duplicidade a investigar).
select task, count(*) as linhas, sum(delta) as liquido from public.credit_ledger where created_at > now() - interval '12 hours' group by task order by liquido;
-- 3) Jobs do run (créditos cobrados por passo) — o run de homologação V8.5.1 (ajuste o prefixo): 'charged' por passo × linhas do extrato.
select client_run, step, state, charged, created_at from public.nx_v5_jobs where client_run like '15|%' and created_at > now() - interval '12 hours' order by created_at;
-- 4) Duplicidade comprovada = mesmo (task, description) debitado ≥ 2× no mesmo minuto SEM estorno correspondente.
select date_trunc('minute', created_at) as minuto, task, description, count(*) as n, sum(delta) as liquido from public.credit_ledger where created_at > now() - interval '12 hours' and delta < 0 group by 1,2,3 having count(*) > 1 order by 1;
-- 5) Reservas em US$ (NÃO são cobrança confirmada): soma por run.
select client_run, count(*) filter (where state='reserved') as reservas, count(*) filter (where state='failed') as liberadas from public.nx_v5_jobs where client_run='usdpool' group by 1;
