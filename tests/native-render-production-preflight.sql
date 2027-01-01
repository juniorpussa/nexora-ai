-- READ ONLY: inspect real schema/roles/bucket and existing policies, not a migration.
BEGIN TRANSACTION READ ONLY;
SELECT
  current_database() AS database_name,
  to_regclass('public.profiles') IS NOT NULL AS profiles_exists,
  EXISTS (
    SELECT 1 FROM pg_attribute a
    WHERE a.attrelid=to_regclass('public.profiles') AND a.attname='id'
      AND NOT a.attisdropped AND a.atttypid='uuid'::regtype AND a.attnotnull
      AND EXISTS (SELECT 1 FROM pg_index i WHERE i.indrelid=a.attrelid
        AND i.indisunique AND i.indisvalid AND i.indimmediate
        AND i.indpred IS NULL AND i.indnkeyatts=1 AND i.indkey[0]=a.attnum)
  ) AS profiles_id_uuid_unique_notnull,
  (SELECT count(*)=3 FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')) AS required_roles_exist,
  to_regclass('public.nx_render_jobs') IS NULL AS queue_name_available,
  (SELECT count(*)=0 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname='public' AND p.proname IN ('nx_render_enqueue','nx_render_claim',
       'nx_render_status','nx_render_complete','nx_render_fail','nx_render_expire')) AS rpc_names_available,
  (SELECT count(*)=0 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname='public' AND c.relname IN ('nx_render_one_active_owner','nx_render_expiry')) AS index_names_available,
  EXISTS (SELECT 1 FROM storage.buckets WHERE id='nexora-private-media' AND public IS FALSE) AS private_media_bucket_exists,
  COALESCE((SELECT relrowsecurity FROM pg_class WHERE oid=to_regclass('storage.objects')),false) AS storage_objects_rls_enabled;
-- Review predicates; private bucket alone does not guarantee safe access.
SELECT policyname, roles, cmd, qual, with_check
FROM pg_policies WHERE schemaname='storage' AND tablename='objects' ORDER BY policyname;
ROLLBACK;
