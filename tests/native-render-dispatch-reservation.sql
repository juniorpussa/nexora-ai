-- Isolated disposable PostgreSQL only, after queue and reservation migrations;
-- requires at least three fixture profiles and an empty render queue.
BEGIN;
DO $test$
DECLARE a uuid; b uuid; c uuid; j uuid; k uuid; l uuid; t uuid;
  op text := 'projects/887485203077/locations/us-central1/operations/test-123';
BEGIN
 SELECT id INTO a FROM public.profiles ORDER BY id LIMIT 1;
 SELECT id INTO b FROM public.profiles ORDER BY id OFFSET 1 LIMIT 1;
 SELECT id INTO c FROM public.profiles ORDER BY id OFFSET 2 LIMIT 1;
 IF c IS NULL OR EXISTS(SELECT 1 FROM public.nx_render_jobs) THEN RAISE EXCEPTION 'Use clean isolated DB with three fixtures'; END IF;
 IF EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace ns ON ns.oid=p.pronamespace WHERE ns.nspname='public'
   AND p.proname IN ('nx_render_reserve_dispatch','nx_render_record_dispatch')
   AND (has_function_privilege('anon',p.oid,'EXECUTE') OR has_function_privilege('authenticated',p.oid,'EXECUTE') OR NOT has_function_privilege('service_role',p.oid,'EXECUTE'))) THEN RAISE EXCEPTION 'Bad RPC grants'; END IF;
 SELECT job_id INTO j FROM public.nx_render_enqueue(a,repeat('a',64));
 SELECT job_id INTO k FROM public.nx_render_enqueue(b,repeat('a',64));
 SELECT job_id INTO l FROM public.nx_render_enqueue(c,repeat('a',64));
 IF public.nx_render_reserve_dispatch(b,j) OR public.nx_render_record_dispatch(a,j,op) THEN RAISE EXCEPTION 'Unauthorized reservation or early acknowledgement'; END IF;
 IF EXISTS(SELECT 1 FROM public.nx_render_claim(j)) THEN RAISE EXCEPTION 'Unreserved claim'; END IF;
 IF NOT public.nx_render_reserve_dispatch(a,j) THEN RAISE EXCEPTION 'First reservation'; END IF;
 IF public.nx_render_reserve_dispatch(a,j) THEN RAISE EXCEPTION 'Duplicate reservation'; END IF;
 IF NOT public.nx_render_reserve_dispatch(b,k) THEN RAISE EXCEPTION 'Second reservation'; END IF;
 IF public.nx_render_reserve_dispatch(c,l) OR EXISTS(SELECT 1 FROM public.nx_render_claim(l)) THEN RAISE EXCEPTION 'Capacity exceeded or unreserved claim'; END IF;
 IF public.nx_render_record_dispatch(b,j,op) OR public.nx_render_record_dispatch(a,j,'projects/other/locations/us-central1/operations/test') THEN RAISE EXCEPTION 'Bad ack'; END IF;
 IF NOT public.nx_render_record_dispatch(a,j,op) OR public.nx_render_record_dispatch(a,j,op) THEN RAISE EXCEPTION 'Ack not create-only'; END IF;
 SELECT lease_token INTO t FROM public.nx_render_claim(j);
 IF t IS NULL OR public.nx_render_reserve_dispatch(c,l) THEN RAISE EXCEPTION 'Running capacity'; END IF;
 IF NOT public.nx_render_fail(j,t,'render_failed') THEN RAISE EXCEPTION 'Fixture failure'; END IF;
 IF NOT public.nx_render_reserve_dispatch(c,l) THEN RAISE EXCEPTION 'Capacity after terminal row'; END IF;
 IF public.nx_render_reserve_dispatch(a,j) THEN RAISE EXCEPTION 'Terminal restart'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.nx_render_jobs WHERE id=j AND dispatch_operation=op AND dispatch_reserved_at IS NOT NULL) THEN RAISE EXCEPTION 'Lost acknowledgement'; END IF;
 RAISE NOTICE 'NATIVE_RENDER_DISPATCH_SQL_OK';
END; $test$;
ROLLBACK;
