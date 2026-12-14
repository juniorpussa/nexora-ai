-- Reverte supabase/nx_hidden_jobs.sql (apaga SOMENTE a tabela/função desta etapa; nada mais é tocado).
begin;
drop function if exists public.nx_hidden_jobs_purge();
drop table if exists public.nx_hidden_jobs;
commit;
