-- REVERSÃO da migração nx_v5_jobs.sql. Remove SOMENTE a fila de jobs V5 (dados de acompanhamento descartáveis: nenhum crédito, pagamento ou perfil é afetado).
-- Depois de remover, o app continua funcionando normalmente (a fila no servidor é opcional; a recuperação local por localStorage permanece).
begin;
drop function if exists public.nx_v5_jobs_purge();
drop table if exists public.nx_v5_jobs;
commit;
