-- NEXORA.AI — read-only production isolation regression, 2026-12-30.
-- Run as the administrative SQL editor role, never as a frontend RPC.
-- No data exports, no real account authentication or credential reads.
-- Temporary session roles and JWT claims exercise the policies; ROLLBACK clears them.
-- Four existing profiles passed the read-only checks in production on 2026-12-30.
-- This is a database-layer check, not a substitute for API/browser account-switch tests.

BEGIN READ ONLY;
DO $audit$
DECLARE uid uuid; expected_p bigint; expected_m bigint; actual_p bigint; actual_m bigint;
  cross_p bigint; cross_m bigint; objects_visible bigint; total_accounts integer:=0;
BEGIN
 FOR uid IN SELECT id FROM public.profiles ORDER BY id LIMIT 20 LOOP
  SELECT count(*) INTO expected_p FROM public.scheduled_posts WHERE user_id=uid;
  SELECT count(*) INTO expected_m FROM public.user_media_library WHERE user_id=uid;
  PERFORM set_config('request.jwt.claim.sub',uid::text,true);
  PERFORM set_config('request.jwt.claims',json_build_object('sub',uid,'role','authenticated')::text,true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  IF current_user <> 'authenticated' OR auth.uid() IS DISTINCT FROM uid
    OR NOT row_security_active('public.scheduled_posts')
    OR NOT row_security_active('public.user_media_library')
    OR NOT row_security_active('storage.objects')
  THEN RAISE EXCEPTION 'Invalid RLS context'; END IF;
  SELECT count(*),count(*) FILTER(WHERE user_id IS DISTINCT FROM uid)
    INTO actual_p,cross_p FROM public.scheduled_posts;
  SELECT count(*),count(*) FILTER(WHERE user_id IS DISTINCT FROM uid)
    INTO actual_m,cross_m FROM public.user_media_library;
  SELECT count(*) INTO objects_visible FROM storage.objects
    WHERE bucket_id IN ('nexora-private-media','nexora-social-media');
  EXECUTE 'RESET ROLE';
  IF actual_p<>expected_p OR actual_m<>expected_m OR cross_p<>0 OR cross_m<>0
  THEN RAISE EXCEPTION 'Account isolation failed'; END IF;
  IF objects_visible<>0
  THEN RAISE EXCEPTION 'Direct storage access as authenticated: % objects',objects_visible; END IF;
  total_accounts:=total_accounts+1;
 END LOOP;
 IF total_accounts=0 THEN RAISE EXCEPTION 'No accounts to validate'; END IF;
 PERFORM set_config('request.jwt.claim.sub','',true);
 PERFORM set_config('request.jwt.claims','{"role":"anon"}',true);
 EXECUTE 'SET LOCAL ROLE anon';
 IF current_user<>'anon' OR NOT row_security_active('storage.objects')
 THEN RAISE EXCEPTION 'Invalid anonymous role context'; END IF;
 SELECT count(*) INTO objects_visible FROM storage.objects
  WHERE bucket_id IN ('nexora-private-media','nexora-social-media');
 EXECUTE 'RESET ROLE';
 IF objects_visible<>0
 THEN RAISE EXCEPTION 'Direct storage access as anon: % objects',objects_visible; END IF;
 PERFORM set_config('nexora.audit_accounts',total_accounts::text,true);
END $audit$;
SELECT 'ISOLAMENTO APROVADO' AS resultado,
  current_setting('nexora.audit_accounts',true) AS contas_verificadas;
ROLLBACK;

BEGIN READ ONLY;
DO $audit$
DECLARE uid uuid; expected_count bigint; observed bigint; foreign_count bigint; checked integer:=0;
BEGIN
 FOR uid IN SELECT id FROM public.profiles ORDER BY id LOOP
  SELECT count(*) INTO expected_count FROM public.social_connections WHERE user_id=uid;
  PERFORM set_config('request.jwt.claim.sub',uid::text,true);
  PERFORM set_config('request.jwt.claims',json_build_object('sub',uid,'role','authenticated')::text,true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  IF auth.uid() IS DISTINCT FROM uid OR NOT row_security_active('public.social_connections')
  THEN RAISE EXCEPTION 'Invalid RLS context'; END IF;
  SELECT count(user_id),count(user_id) FILTER(WHERE user_id IS DISTINCT FROM uid)
    INTO observed,foreign_count FROM public.social_connections;
  IF has_column_privilege(current_user,'public.social_connections','access_token','SELECT')
    OR has_column_privilege(current_user,'public.social_connections','refresh_token','SELECT')
  THEN RAISE EXCEPTION 'Tokens exposed'; END IF;
  EXECUTE 'RESET ROLE';
  IF observed<>expected_count OR foreign_count<>0
  THEN RAISE EXCEPTION 'Social isolation failed'; END IF;
  checked:=checked+1;
 END LOOP;
 IF checked=0 THEN RAISE EXCEPTION 'No accounts to validate'; END IF;
 PERFORM set_config('nexora.audit_accounts',checked::text,true);
END $audit$;
SELECT 'CONEXOES E TOKENS PROTEGIDOS' AS resultado,
  current_setting('nexora.audit_accounts',true) AS contas;
ROLLBACK;

-- Expected 0 rows: no SECURITY DEFINER routine callable by client roles.
SELECT p.proname AS funcao,pg_get_function_identity_arguments(p.oid) AS argumentos,
  has_function_privilege('anon',p.oid,'EXECUTE') AS anon,
  has_function_privilege('authenticated',p.oid,'EXECUTE') AS autenticado
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE n.nspname='public' AND p.prosecdef
  AND (has_function_privilege('anon',p.oid,'EXECUTE')
       OR has_function_privilege('authenticated',p.oid,'EXECUTE'))
ORDER BY 1,2;

-- Inspect column privileges as well as table privileges: some social connection
-- metadata is intentionally available only under account RLS, not the tokens.
SELECT c.relname AS tabela,c.relrowsecurity AS rls,
  has_any_column_privilege('anon',c.oid,'SELECT') AS anon_leitura,
  has_any_column_privilege('authenticated',c.oid,'SELECT') AS usuario_leitura,
  has_any_column_privilege('authenticated',c.oid,'INSERT') AS usuario_insercao,
  has_any_column_privilege('authenticated',c.oid,'UPDATE') AS usuario_alteracao
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='public' AND c.relkind IN ('r','p')
ORDER BY 1;
