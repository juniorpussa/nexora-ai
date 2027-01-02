-- Read-only production gate: old economy ledger and private media writes.
SELECT
 (SELECT relrowsecurity FROM pg_class
  WHERE oid = 'public.nx_v5_jobs'::regclass) AS recibos_rls,
 NOT EXISTS (
  SELECT 1 FROM pg_roles r
  WHERE r.rolname IN ('anon','authenticated')
    AND (has_table_privilege(r.rolname,'public.nx_v5_jobs',
         'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
      OR has_any_column_privilege(r.rolname,'public.nx_v5_jobs',
         'SELECT,INSERT,UPDATE,REFERENCES'))
 ) AS recibos_protegidos,
 (SELECT count(*) FROM pg_policies
  WHERE schemaname='storage' AND tablename='objects') AS storage_politicas,
 (SELECT coalesce(with_check,qual) FROM pg_policies
  WHERE schemaname='storage' AND tablename='objects'
    AND policyname='nexora_private_media_server_only') AS storage_escrita,
 (SELECT count(*) FROM (
   SELECT user_id,client_run
   FROM public.nx_v5_jobs
   WHERE client_run ~ '^eco:[0-9a-fA-F-]{36}$'
     AND state IN ('submitted','done')
     AND regen_token ~ '^[0-9a-f]{64}$'
     AND ((step='eco_video' AND charged=3)
       OR (step='eco_voice' AND charged=1))
   GROUP BY user_id,client_run
   HAVING count(DISTINCT step)=2
 ) AS pares) AS producoes_candidatas;