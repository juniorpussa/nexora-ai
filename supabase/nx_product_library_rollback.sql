-- ROLLBACK da MINHA BIBLIOTECA (Etapa 4). ATENÇÃO: apaga TODOS os produtos salvos de todos os usuários.
-- Só execute se quiser remover a funcionalidade por completo. Sem este rollback, basta não usar a rota /api/library.
drop table if exists public.nx_product_library;
