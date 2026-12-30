-- Administrative credit changes: append-only audit and exact, idempotent transaction.
-- Deploy this migration before the matching Cloudflare Pages release.
BEGIN;
CREATE TABLE IF NOT EXISTS public.nx_admin_credit_operations (
  request_id uuid PRIMARY KEY,
  actor_id uuid NOT NULL,
  target_id uuid NOT NULL,
  amount integer NOT NULL CHECK (amount <> 0),
  plan_name text NOT NULL,
  description text NOT NULL,
  resulting_balance integer NOT NULL CHECK (resulting_balance >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.nx_admin_credit_operations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.nx_admin_credit_operations FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.nx_admin_credit_adjust(
  p_actor uuid, p_target uuid, p_amount integer, p_plan text,
  p_description text, p_request uuid
)
RETURNS TABLE(ok boolean, applied boolean, new_balance integer, reason text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  previous public.nx_admin_credit_operations%ROWTYPE;
  current_balance integer;
  next_balance bigint;
BEGIN
  IF p_actor IS NULL OR p_target IS NULL OR p_request IS NULL OR
     p_amount IS NULL OR p_amount = 0 OR p_plan IS NULL OR p_description IS NULL OR
     char_length(p_plan) > 120 OR char_length(p_description) NOT BETWEEN 1 AND 240 THEN
    RETURN QUERY SELECT false, false, NULL::integer, 'invalid'::text; RETURN;
  END IF;

  -- Stable lock order serializes concurrent adjustments, including self-adjustments.
  PERFORM 1 FROM public.profiles p WHERE p.id IN (p_actor, p_target) ORDER BY p.id FOR UPDATE;
  IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = p_actor AND p.is_admin IS TRUE) THEN
    RETURN QUERY SELECT false, false, NULL::integer, 'forbidden'::text; RETURN;
  END IF;

  -- Same key cannot be used concurrently, even for different target profiles.
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('nx_admin_credit:' || p_request::text, 0));
  SELECT * INTO previous FROM public.nx_admin_credit_operations o WHERE o.request_id = p_request;
  IF FOUND THEN
    IF previous.actor_id = p_actor AND previous.target_id = p_target AND previous.amount = p_amount AND
       previous.plan_name = p_plan AND previous.description = p_description THEN
      RETURN QUERY SELECT true, false, previous.resulting_balance, 'replayed'::text; RETURN;
    END IF;
    RETURN QUERY SELECT false, false, NULL::integer, 'conflict'::text; RETURN;
  END IF;
  SELECT p.credits INTO current_balance FROM public.profiles p WHERE p.id = p_target;
  IF NOT FOUND OR current_balance IS NULL THEN
    RETURN QUERY SELECT false, false, NULL::integer, 'not_found'::text; RETURN;
  END IF;
  next_balance := current_balance::bigint + p_amount::bigint;
  IF next_balance < 0 OR next_balance > 2147483647 THEN
    RETURN QUERY SELECT false, false, NULL::integer, 'insufficient'::text; RETURN;
  END IF;

  UPDATE public.profiles p
    SET credits = next_balance::integer,
        plan_name = COALESCE(NULLIF(p_plan, ''), p.plan_name)
    WHERE p.id = p_target;
  INSERT INTO public.credit_ledger(user_id, delta, balance_after, task, description, reference_id)
    VALUES (p_target, p_amount, next_balance::integer, 'admin_adjust', p_description, 'admin_v2_' || p_request::text);
  INSERT INTO public.nx_admin_credit_operations(request_id, actor_id, target_id, amount, plan_name, description, resulting_balance)
    VALUES (p_request, p_actor, p_target, p_amount, p_plan, p_description, next_balance::integer);
  RETURN QUERY SELECT true, true, next_balance::integer, 'applied'::text;
END;
$fn$;
REVOKE ALL ON FUNCTION public.nx_admin_credit_adjust(uuid,uuid,integer,text,text,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.nx_admin_credit_adjust(uuid,uuid,integer,text,text,uuid) TO service_role;
-- Transactional database smoke test: no balance or audit row survives.
DO $test$
DECLARE
  a uuid; initial integer; r uuid := gen_random_uuid(); result record;
BEGIN
  IF has_function_privilege('anon', 'public.nx_admin_credit_adjust(uuid,uuid,integer,text,text,uuid)', 'EXECUTE') OR
     has_function_privilege('authenticated', 'public.nx_admin_credit_adjust(uuid,uuid,integer,text,text,uuid)', 'EXECUTE') OR
     NOT has_function_privilege('service_role', 'public.nx_admin_credit_adjust(uuid,uuid,integer,text,text,uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Unexpected RPC privileges';
  END IF;
  SELECT p.id, p.credits INTO a, initial FROM public.profiles p
    WHERE p.is_admin IS TRUE AND p.credits BETWEEN 0 AND 2147483645 ORDER BY p.id LIMIT 1;
  IF a IS NULL THEN RAISE EXCEPTION 'No suitable administrator for rollback test'; END IF;
  BEGIN
    SELECT * INTO result FROM public.nx_admin_credit_adjust(a,a,1,'','Rollback smoke test',r);
    IF result.ok IS DISTINCT FROM TRUE OR result.applied IS DISTINCT FROM TRUE OR result.new_balance IS DISTINCT FROM initial+1 THEN RAISE EXCEPTION 'Adjustment test failed'; END IF;
    SELECT * INTO result FROM public.nx_admin_credit_adjust(a,a,1,'','Rollback smoke test',r);
    IF result.ok IS DISTINCT FROM TRUE OR result.applied IS DISTINCT FROM FALSE OR result.new_balance IS DISTINCT FROM initial+1 THEN RAISE EXCEPTION 'Idempotent retry failed'; END IF;
    SELECT * INTO result FROM public.nx_admin_credit_adjust(a,a,2,'','Rollback smoke test',r);
    IF result.ok IS DISTINCT FROM FALSE OR result.reason IS DISTINCT FROM 'conflict' THEN RAISE EXCEPTION 'Conflict protection failed'; END IF;
    SELECT * INTO result FROM public.nx_admin_credit_adjust(a,a,-(initial+2),'','Rollback overdraw test',gen_random_uuid());
    IF result.ok IS DISTINCT FROM FALSE OR result.reason IS DISTINCT FROM 'insufficient' THEN RAISE EXCEPTION 'Overdraw protection failed'; END IF;
    IF (SELECT count(*) FROM public.credit_ledger l WHERE l.reference_id='admin_v2_'||r::text) <> 1 THEN RAISE EXCEPTION 'Ledger duplication'; END IF;
    RAISE SQLSTATE 'NX001' USING MESSAGE = 'Intentional test rollback';
  EXCEPTION WHEN SQLSTATE 'NX001' THEN NULL;
  END;
  IF EXISTS (SELECT 1 FROM public.nx_admin_credit_operations o WHERE o.request_id=r) OR
     EXISTS (SELECT 1 FROM public.credit_ledger l WHERE l.reference_id='admin_v2_'||r::text) THEN
    RAISE EXCEPTION 'Test rollback failed';
  END IF;
END;
$test$;
NOTIFY pgrst, 'reload schema';
COMMIT;

SELECT 'Atomic credit adjustment and rollback tests passed' AS result;