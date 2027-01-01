-- Execute ONLY against an isolated Postgres/Supabase test DB after migration.
-- Requires two fixture profiles in public.profiles. All job writes rolled back.
BEGIN;
DO $test$
DECLARE a uuid; b uuid; j uuid; k uuid; t uuid; u uuid; s text; n integer; yes boolean;
BEGIN
 SELECT id INTO a FROM public.profiles ORDER BY id LIMIT 1;
 SELECT id INTO b FROM public.profiles WHERE id<>a ORDER BY id LIMIT 1;
 IF a IS NULL OR b IS NULL OR EXISTS(SELECT 1 FROM public.nx_render_jobs) THEN RAISE EXCEPTION 'Use clean isolated DB with two fixtures'; END IF;
 IF has_table_privilege('anon','public.nx_render_jobs','SELECT') OR has_table_privilege('authenticated','public.nx_render_jobs','SELECT') OR has_table_privilege('service_role','public.nx_render_jobs','UPDATE') THEN RAISE EXCEPTION 'Unexpected table privilege'; END IF;
 IF EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace ns ON ns.oid=p.pronamespace WHERE ns.nspname='public' AND p.proname IN ('nx_render_enqueue','nx_render_claim','nx_render_status','nx_render_complete','nx_render_fail','nx_render_expire') AND (has_function_privilege('anon',p.oid,'EXECUTE') OR has_function_privilege('authenticated',p.oid,'EXECUTE') OR NOT has_function_privilege('service_role',p.oid,'EXECUTE'))) THEN RAISE EXCEPTION 'Bad RPC grants'; END IF;
 SELECT job_id,created INTO j,yes FROM public.nx_render_enqueue(a,repeat('a',64));
 IF j IS NULL OR yes IS DISTINCT FROM true THEN RAISE EXCEPTION 'First enqueue'; END IF;
 SELECT job_id,created INTO k,yes FROM public.nx_render_enqueue(a,repeat('a',64));
 IF k IS DISTINCT FROM j OR yes IS DISTINCT FROM false THEN RAISE EXCEPTION 'Replay'; END IF;
 SELECT job_status INTO s FROM public.nx_render_enqueue(a,repeat('b',64));
 IF s IS DISTINCT FROM 'owner_busy' THEN RAISE EXCEPTION 'Owner cap'; END IF;
 SELECT job_id INTO k FROM public.nx_render_enqueue(b,repeat('a',64));
 IF k IS NULL OR k=j THEN RAISE EXCEPTION 'Owner collision'; END IF;
 SELECT count(*) INTO n FROM public.nx_render_status(b,j);
 IF n<>0 THEN RAISE EXCEPTION 'Cross-owner status'; END IF;
 SELECT lease_token INTO t FROM public.nx_render_claim(j);
 IF t IS NULL THEN RAISE EXCEPTION 'Claim'; END IF;
 SELECT count(*) INTO n FROM public.nx_render_claim(j);
 IF n<>0 THEN RAISE EXCEPTION 'Double claim'; END IF;
 IF public.nx_render_complete(j,gen_random_uuid(),repeat('c',64),100) THEN RAISE EXCEPTION 'Wrong token'; END IF;
 IF public.nx_render_complete(j,t,repeat('c',64),52428801) THEN RAISE EXCEPTION 'Oversize accepted'; END IF;
 IF NOT public.nx_render_complete(j,t,repeat('c',64),100) THEN RAISE EXCEPTION 'Completion'; END IF;
 IF public.nx_render_complete(j,t,repeat('c',64),100) THEN RAISE EXCEPTION 'Replayed completion'; END IF;
 SELECT count(*) INTO n FROM public.nx_render_status(a,j) WHERE job_status='succeeded' AND result_object=a::text||'/native-render/'||j::text||'/'||t::text||'.mp4';
 IF n<>1 THEN RAISE EXCEPTION 'Result namespace'; END IF;
 SELECT lease_token INTO u FROM public.nx_render_claim(k);
 IF u IS NULL THEN RAISE EXCEPTION 'Second owner claim'; END IF;
 -- Admin-only manipulation for fixture, not an RPC exposed to application.
 UPDATE public.nx_render_jobs SET lease_until=clock_timestamp()-interval '1 second' WHERE id=k;
 IF public.nx_render_complete(k,u,repeat('d',64),100) THEN RAISE EXCEPTION 'Expired token accepted'; END IF;
 IF public.nx_render_expire()<>1 THEN RAISE EXCEPTION 'Expire'; END IF;
 SELECT count(*) INTO n FROM public.nx_render_claim(k);
 IF n<>0 THEN RAISE EXCEPTION 'Automatic retry'; END IF;
 SELECT count(*) INTO n FROM public.nx_render_status(b,k) WHERE job_status='failed' AND error_code='lease_expired';
 IF n<>1 THEN RAISE EXCEPTION 'Expiry status'; END IF;
 RAISE NOTICE 'NATIVE_RENDER_QUEUE_SQL_OK';
END; $test$;
ROLLBACK;
