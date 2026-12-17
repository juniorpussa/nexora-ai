-- Rollback do livro-razão do Creative Studio (apaga o histórico de custos do Studio — exporte antes se necessário).
drop table if exists public.nx_studio_ledger;
