-- ROLLBACK da MINHA BIBLIOTECA. ATENÇÃO: apaga TODOS os produtos salvos e as cotas. Só execute para remover a funcionalidade por completo.
-- Antes, remova os objetos do bucket (Storage > nx-library-private) ou apague-os pela API; o SQL não apaga arquivos do Storage.
drop table if exists public.nx_library_quota;
drop table if exists public.nx_product_library;
-- delete from storage.buckets where id = 'nx-library-private';   -- só após esvaziar o bucket
