-- Single read-only SELECT: inspect real schema/roles/bucket and existing policies.
WITH checks AS (
  SELECT '01 profiles UUID primary/unique key' AS check_name,
    EXISTS (
      SELECT 1 FROM pg_attribute a
      WHERE a.attrelid=to_regclass('public.profiles') AND a.attname='id'
        AND NOT a.attisdropped AND a.atttypid='uuid'::regtype AND a.attnotnull
        AND EXISTS (SELECT 1 FROM pg_index i WHERE i.indrelid=a.attrelid
          AND i.indisunique AND i.indisvalid AND i.indimmediate
          AND i.indpred IS NULL AND i.indnkeyatts=1 AND i.indkey[0]=a.attnum)
    ) AS passed
  UNION ALL SELECT '02 required roles',
    (SELECT count(*)=3 FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role'))
  UNION ALL SELECT '03 queue table name available',to_regclass('public.nx_render_jobs') IS NULL
  UNION ALL SELECT '04 RPC names available',
    (SELECT count(*)=0 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
      WHERE n.nspname='public' AND p.proname IN ('nx_render_enqueue','nx_render_claim',
      'nx_render_status','nx_render_complete','nx_render_fail','nx_render_expire'))
  UNION ALL SELECT '05 index names available',
    (SELECT count(*)=0 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname='public' AND c.relname IN ('nx_render_one_active_owner','nx_render_expiry'))
  UNION ALL SELECT '06 private media bucket',
    EXISTS (SELECT 1 FROM storage.buckets WHERE id='nexora-private-media' AND public IS FALSE)
  UNION ALL SELECT '07 storage objects RLS',
    COALESCE((SELECT relrowsecurity FROM pg_class WHERE oid=to_regclass('storage.objects')),false)
)
SELECT check_name AS item, CASE WHEN passed THEN 'OK' ELSE 'BLOCK' END AS result, '' AS detail FROM checks
UNION ALL
SELECT 'POLICY: '||policyname,'REVIEW',
       'roles='||roles::text||'; cmd='||cmd||'; using='||coalesce(qual,'')||'; check='||coalesce(with_check,'')
FROM pg_policies WHERE schemaname='storage' AND tablename='objects'
ORDER BY item;
