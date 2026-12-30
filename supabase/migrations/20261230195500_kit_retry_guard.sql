-- Each included kit operation consumes one durable allowance from a real
-- same-account debit. A client flag alone never grants a free provider call.
BEGIN;
CREATE TABLE IF NOT EXISTS public.nx_kit_retry_usage (
  reference_id text PRIMARY KEY,
  user_id uuid NOT NULL,
  used integer NOT NULL CHECK (used BETWEEN 1 AND 8),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.nx_kit_retry_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.nx_kit_retry_usage FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.nx_use_kit_retry(p_user_id uuid,p_reference_id text)
RETURNS TABLE(allowed boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $fn$
DECLARE
  v_used integer;
BEGIN
  IF p_user_id IS NULL OR p_reference_id IS NULL OR
    p_reference_id !~ '^gen_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    RETURN QUERY SELECT false; RETURN;
  END IF;
  -- Serialize against refunds and concurrent consumers.
  PERFORM 1 FROM public.profiles p WHERE p.id=p_user_id FOR UPDATE;
  IF NOT FOUND OR NOT EXISTS (
    SELECT 1 FROM public.credit_ledger l
    WHERE l.user_id=p_user_id AND l.reference_id=p_reference_id
      AND l.delta=-1 AND l.task IN ('generate_angle','remove_bg')
      AND l.created_at >= now()-interval '15 minutes' AND l.created_at<=now()
  ) OR EXISTS (
    SELECT 1 FROM public.credit_ledger l WHERE l.reference_id='ref_'||p_reference_id
  ) THEN
    RETURN QUERY SELECT false; RETURN;
  END IF;
  INSERT INTO public.nx_kit_retry_usage AS u(reference_id,user_id,used)
    VALUES(p_reference_id,p_user_id,1)
    ON CONFLICT(reference_id) DO UPDATE SET used=u.used+1
      WHERE u.user_id=p_user_id AND u.used<8
    RETURNING used INTO v_used;
  RETURN QUERY SELECT v_used IS NOT NULL;
END;
$fn$;
REVOKE ALL ON FUNCTION public.nx_use_kit_retry(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.nx_use_kit_retry(uuid,text) TO service_role;
NOTIFY pgrst,'reload schema';
COMMIT;
