-- NEXORA: optimize owner-only RLS predicates without changing roles or access.
-- Production first applied 2026-12-31. Advisor performance warnings fell from 7 to 0.
-- Accept the already optimized definitions for safe reapplication.
BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '20s';
DO $$
DECLARE n integer;
BEGIN
 SELECT count(*) INTO n FROM pg_policies WHERE schemaname='public' AND permissive='PERMISSIVE' AND (
  (tablename='profiles' AND policyname='Users read own profile' AND cmd='SELECT' AND roles='{public}'::name[] AND regexp_replace(qual, '[[:space:]]+', ' ', 'g') IN ('(auth.uid() = id)', '(( SELECT auth.uid() AS uid) = id)') AND with_check IS NULL) OR
  (tablename='credit_ledger' AND policyname='Users read own ledger' AND cmd='SELECT' AND roles='{public}'::name[] AND regexp_replace(qual, '[[:space:]]+', ' ', 'g') IN ('(auth.uid() = user_id)', '(( SELECT auth.uid() AS uid) = user_id)') AND with_check IS NULL) OR
  (tablename='scheduled_posts' AND policyname='Users manage own scheduled posts' AND cmd='ALL' AND roles='{public}'::name[] AND regexp_replace(qual, '[[:space:]]+', ' ', 'g') IN ('(auth.uid() = user_id)', '(( SELECT auth.uid() AS uid) = user_id)') AND regexp_replace(with_check, '[[:space:]]+', ' ', 'g') IN ('(auth.uid() = user_id)', '(( SELECT auth.uid() AS uid) = user_id)')) OR
  (tablename='social_connections' AND policyname='social_connections_owner_select' AND cmd='SELECT' AND roles='{authenticated}'::name[] AND regexp_replace(qual, '[[:space:]]+', ' ', 'g') IN ('(auth.uid() = user_id)', '(( SELECT auth.uid() AS uid) = user_id)') AND with_check IS NULL) OR
  (tablename='user_media_library' AND policyname='Users can delete own media library' AND cmd='DELETE' AND roles='{public}'::name[] AND regexp_replace(qual, '[[:space:]]+', ' ', 'g') IN ('(auth.uid() = user_id)', '(( SELECT auth.uid() AS uid) = user_id)') AND with_check IS NULL) OR
  (tablename='user_media_library' AND policyname='Users can insert own media library' AND cmd='INSERT' AND roles='{public}'::name[] AND qual IS NULL AND regexp_replace(with_check, '[[:space:]]+', ' ', 'g') IN ('(auth.uid() = user_id)', '(( SELECT auth.uid() AS uid) = user_id)')) OR
  (tablename='user_media_library' AND policyname='Users can view own media library' AND cmd='SELECT' AND roles='{public}'::name[] AND regexp_replace(qual, '[[:space:]]+', ' ', 'g') IN ('(auth.uid() = user_id)', '(( SELECT auth.uid() AS uid) = user_id)') AND with_check IS NULL)
 );
 IF n <> 7 THEN RAISE EXCEPTION 'Policy drift: expected seven matching policies, got %', n; END IF;
END $$;
ALTER POLICY "Users read own profile" ON public."profiles" USING ((SELECT auth.uid()) = id);
ALTER POLICY "Users read own ledger" ON public."credit_ledger" USING ((SELECT auth.uid()) = user_id);
ALTER POLICY "Users manage own scheduled posts" ON public."scheduled_posts" USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
ALTER POLICY "social_connections_owner_select" ON public."social_connections" USING ((SELECT auth.uid()) = user_id);
ALTER POLICY "Users can delete own media library" ON public."user_media_library" USING ((SELECT auth.uid()) = user_id);
ALTER POLICY "Users can insert own media library" ON public."user_media_library" WITH CHECK ((SELECT auth.uid()) = user_id);
ALTER POLICY "Users can view own media library" ON public."user_media_library" USING ((SELECT auth.uid()) = user_id);
COMMIT;
