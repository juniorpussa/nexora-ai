-- NEXORA.AI: least privilege on critical application tables.
-- Applied and independently verified in production on 2027-01-01.
-- No user rows, balance, storage objects, RLS policies, or service privileges changed.
-- Safe to reapply: compare effective operational privileges before and after.
BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '15s';
DO $guard$
DECLARE
  before_access jsonb;
  after_access jsonb;
  n integer;
BEGIN
  SELECT jsonb_agg(jsonb_build_array(r,t,p,has_table_privilege(r,t,p)) ORDER BY r,t,p)
    INTO before_access
  FROM unnest(ARRAY['anon','authenticated','service_role']) r
  CROSS JOIN unnest(ARRAY['public.profiles','public.credit_ledger','public.scheduled_posts']) t
  CROSS JOIN unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','TRIGGER','REFERENCES']) p
  WHERE r = 'service_role' OR p IN ('SELECT','INSERT','UPDATE','DELETE');
  EXECUTE 'REVOKE TRUNCATE, TRIGGER, REFERENCES ON TABLE public.profiles, public.credit_ledger, public.scheduled_posts FROM anon, authenticated';
  SELECT count(*) INTO n
  FROM unnest(ARRAY['anon','authenticated']) r
  CROSS JOIN unnest(ARRAY['public.profiles','public.credit_ledger','public.scheduled_posts']) t
  CROSS JOIN unnest(ARRAY['TRUNCATE','TRIGGER','REFERENCES']) p
  WHERE has_table_privilege(r,t,p);
  IF n <> 0 THEN RAISE EXCEPTION 'Unexpected table privileges remain: %',n; END IF;
  SELECT jsonb_agg(jsonb_build_array(r,t,p,has_table_privilege(r,t,p)) ORDER BY r,t,p)
    INTO after_access
  FROM unnest(ARRAY['anon','authenticated','service_role']) r
  CROSS JOIN unnest(ARRAY['public.profiles','public.credit_ledger','public.scheduled_posts']) t
  CROSS JOIN unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','TRIGGER','REFERENCES']) p
  WHERE r = 'service_role' OR p IN ('SELECT','INSERT','UPDATE','DELETE');
  IF before_access IS DISTINCT FROM after_access THEN RAISE EXCEPTION 'Operational privilege drift; abort'; END IF;
END $guard$;
COMMIT;
