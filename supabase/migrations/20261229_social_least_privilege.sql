-- NEXORA.AI – restore least privilege from the original social module migration.
-- Applied in production 2026-12-29 after successful rollback rehearsal.
-- No deletion of user data, no token rotation, no change to existing credit balances.
BEGIN;
SET LOCAL lock_timeout = '3s';
REVOKE ALL PRIVILEGES ON TABLE public.social_connections FROM PUBLIC, anon, authenticated;
GRANT SELECT (id,user_id,platform,account_name,account_id,expires_at,status,updated_at) ON public.social_connections TO authenticated;
DROP POLICY IF EXISTS "Users manage own social connections" ON public.social_connections;
DROP POLICY IF EXISTS social_connections_owner_select ON public.social_connections;
CREATE POLICY social_connections_owner_select ON public.social_connections FOR SELECT TO authenticated USING (auth.uid() = user_id);
ALTER FUNCTION public.deduct_credits(integer,text,text,uuid) SET search_path TO '';
ALTER FUNCTION public.nx_v5_jobs_purge() SET search_path TO '';
ALTER FUNCTION public.nx_hidden_jobs_purge() SET search_path TO '';
ALTER FUNCTION public.handle_new_user() SET search_path TO '';
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
    IF has_column_privilege(r,'public.social_connections','access_token','SELECT') OR has_column_privilege(r,'public.social_connections','refresh_token','SELECT') OR has_any_column_privilege(r,'public.social_connections','INSERT') OR has_any_column_privilege(r,'public.social_connections','UPDATE') OR has_table_privilege(r,'public.social_connections','DELETE') OR has_function_privilege(r,'public.handle_new_user()','EXECUTE') THEN
      RAISE EXCEPTION 'Unsafe client privilege remains';
    END IF;
  END LOOP;
  IF NOT has_column_privilege('authenticated','public.social_connections','account_name','SELECT') OR NOT (SELECT relrowsecurity FROM pg_class WHERE oid='public.social_connections'::regclass) OR NOT has_table_privilege('service_role','public.social_connections','SELECT') OR NOT has_table_privilege('service_role','public.social_connections','INSERT') OR NOT has_table_privilege('service_role','public.social_connections','UPDATE') OR NOT has_table_privilege('service_role','public.social_connections','DELETE') OR NOT has_function_privilege('service_role','public.deduct_credits(integer,text,text,uuid)','EXECUTE') OR NOT has_function_privilege('service_role','public.add_credits(uuid,integer,text,text,text)','EXECUTE') THEN
    RAISE EXCEPTION 'Required service privileges missing; rollback';
  END IF;
END $$;
COMMIT;
