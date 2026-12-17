-- ROLLBACK da MINHA BIBLIOTECA (v3). ATENÇÃO: apaga TODOS os produtos salvos, reservas e cotas. Só execute para remover a funcionalidade por completo.
-- Antes, esvazie o bucket nx-library-private (Storage) — o SQL não apaga arquivos do Storage.
begin;
drop function if exists public.nx_library_commit(uuid, uuid, jsonb);
drop function if exists public.nx_library_release(uuid, uuid);
drop function if exists public.nx_library_reserve(uuid, bigint, bigint, uuid, int);
drop function if exists public.nx_library_usage(uuid, int);
drop table if exists public.nx_library_reservations;
drop table if exists public.nx_library_quota;
drop table if exists public.nx_product_library;
commit;
-- delete from storage.buckets where id = 'nx-library-private';   -- só após esvaziar o bucket
