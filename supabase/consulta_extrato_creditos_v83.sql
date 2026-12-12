-- NEXORA v8.3 — conciliação dos 3 créditos extras (32 debitados × 29 nos jobs). SOMENTE LEITURA. Rode no SQL Editor do Supabase.
-- 1) Débitos/estornos da janela da produção de 12/12/2026 (UTC) — compare 'task' e 'description' com os passos (video_b1/b2/bp/b3).
select created_at, delta, balance_after, task, description
from public.credit_ledger
where created_at between '2026-12-12 02:10:00+00' and '2026-12-12 02:40:00+00'
order by created_at;
-- 2) Soma líquida na janela (esperado: -29 se só os 9 jobs cobraram; -32 confirma 3 créditos extras = 1 regeneração 'bp' de 3).
select sum(delta) as liquido, count(*) filter (where delta < 0) as debitos, count(*) filter (where delta > 0) as estornos
from public.credit_ledger where created_at between '2026-12-12 02:10:00+00' and '2026-12-12 02:40:00+00';
-- 3) Regenerações gravadas a partir da v8.3 (livro separado '<run>|regen'): créditos por regeneração.
select client_run, step, charged, state, created_at from public.nx_v5_jobs where client_run like '%|regen' order by created_at;
