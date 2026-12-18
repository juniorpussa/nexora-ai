-- Rollback do histórico do Creative Studio V9 (apaga o histórico de criações — exporte antes se necessário).
drop table if exists public.nx_studio_history;
