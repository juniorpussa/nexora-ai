-- Refund only a previously recorded server-generated debit, exactly once.
-- Additive migration; no balance or ledger entries are modified on deployment.
BEGIN;
CREATE OR REPLACE FUNCTION public.nx_generation_refund(p_user_id uuid, p_reference_id text)
RETURNS TABLE(ok boolean, applied boolean, new_balance integer, reason text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  original public.credit_ledger%ROWTYPE;
  previous public.credit_ledger%ROWTYPE;
  balance_now integer;
  balance_next bigint;
  refund_ref text;
BEGIN
  IF p_user_id IS NULL OR p_reference_id IS NULL OR
     p_reference_id !~ '^gen_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    RETURN QUERY SELECT false, false, NULL::integer, 'invalid'::text; RETURN;
  END IF;
  -- Same profile lock used by deduct_credits. No read/modify/write from HTTP.
  SELECT p.credits INTO balance_now FROM public.profiles p WHERE p.id=p_user_id FOR UPDATE;
  IF NOT FOUND OR balance_now IS NULL THEN
    RETURN QUERY SELECT false, false, NULL::integer, 'not_found'::text; RETURN;
  END IF;
  SELECT l.* INTO original FROM public.credit_ledger l
    WHERE l.reference_id=p_reference_id AND l.user_id=p_user_id AND l.delta<0;
  IF NOT FOUND THEN
    RETURN QUERY SELECT false, false, NULL::integer, 'debit_not_found'::text; RETURN;
  END IF;
  refund_ref := 'ref_' || p_reference_id;
  SELECT l.* INTO previous FROM public.credit_ledger l WHERE l.reference_id=refund_ref;
  IF FOUND THEN
    IF previous.user_id=p_user_id AND previous.delta::bigint=-(original.delta::bigint)
       AND previous.task=original.task || '_refund' THEN
      RETURN QUERY SELECT true, false, balance_now, 'replayed'::text; RETURN;
    END IF;
    RETURN QUERY SELECT false, false, NULL::integer, 'conflict'::text; RETURN;
  END IF;
  balance_next := balance_now::bigint - original.delta::bigint;
  IF balance_now<0 OR balance_next>2147483647 THEN
    RETURN QUERY SELECT false,false,NULL::integer,'invalid_balance'::text; RETURN;
  END IF;
  UPDATE public.profiles p SET credits=balance_next::integer, updated_at=now() WHERE p.id=p_user_id;
  INSERT INTO public.credit_ledger(user_id,delta,balance_after,task,description,reference_id)
  VALUES(p_user_id,(-original.delta::bigint)::integer,balance_next::integer,
         original.task || '_refund','Estorno de geração vinculado ao débito original',refund_ref);
  RETURN QUERY SELECT true,true,balance_next::integer,'applied'::text;
END;
$fn$;
REVOKE ALL ON FUNCTION public.nx_generation_refund(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.nx_generation_refund(uuid,text) TO service_role;
NOTIFY pgrst, 'reload schema';
COMMIT;
