-- Candidate: private native 10s finishing queue. NOT applied to production.
-- No route, scheduled trigger, provider call, storage grant or credit mutation.
-- The trusted coordinator must authenticate the owner and stage/verify all inputs.
BEGIN;
CREATE TABLE public.nx_render_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  input_sha256 text NOT NULL CHECK (input_sha256 ~ '^[0-9a-f]{64}$'),
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','running','succeeded','failed')),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  lease_token uuid,
  lease_until timestamptz,
  result_sha256 text CHECK (result_sha256 ~ '^[0-9a-f]{64}$'),
  result_bytes integer CHECK (result_bytes BETWEEN 1 AND 52428800),
  result_object text,
  error_code text CHECK (error_code IN ('input_invalid','render_failed','storage_failed','dispatch_expired','lease_expired')),
  UNIQUE(owner_id,input_sha256),
  CHECK (
    (status='queued' AND lease_token IS NULL AND lease_until IS NULL AND result_sha256 IS NULL AND result_bytes IS NULL AND result_object IS NULL AND error_code IS NULL) OR
    (status='running' AND lease_token IS NOT NULL AND lease_until IS NOT NULL AND result_sha256 IS NULL AND result_bytes IS NULL AND result_object IS NULL AND error_code IS NULL) OR
    (status='succeeded' AND lease_token IS NULL AND lease_until IS NULL AND result_sha256 IS NOT NULL AND result_bytes IS NOT NULL AND result_object IS NOT NULL AND error_code IS NULL) OR
    (status='failed' AND lease_token IS NULL AND lease_until IS NULL AND result_sha256 IS NULL AND result_bytes IS NULL AND result_object IS NULL AND error_code IS NOT NULL)
  )
);
CREATE UNIQUE INDEX nx_render_one_active_owner ON public.nx_render_jobs(owner_id) WHERE status IN ('queued','running');
CREATE INDEX nx_render_expiry ON public.nx_render_jobs(status,lease_until,created_at) WHERE status IN ('queued','running');
ALTER TABLE public.nx_render_jobs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.nx_render_jobs FROM PUBLIC,anon,authenticated,service_role;
-- No direct client policy; service-role coordinator uses only restricted RPCs.

CREATE FUNCTION public.nx_render_enqueue(p_owner uuid,p_input_sha256 text)
RETURNS TABLE(job_id uuid,job_status text,created boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $fn$
DECLARE j public.nx_render_jobs%ROWTYPE;
BEGIN
  IF p_owner IS NULL OR p_input_sha256 IS NULL OR p_input_sha256 !~ '^[0-9a-f]{64}$' THEN
    RAISE EXCEPTION 'Invalid render submission';
  END IF;
  -- Same owner/hash always yields the same job, including on replay of a
  -- network failure. Other active work for this owner is never replaced.
  INSERT INTO public.nx_render_jobs(owner_id,input_sha256) VALUES(p_owner,p_input_sha256)
    ON CONFLICT DO NOTHING RETURNING * INTO j;
  IF FOUND THEN RETURN QUERY SELECT j.id,j.status,true; RETURN; END IF;
  SELECT r.* INTO j FROM public.nx_render_jobs r WHERE r.owner_id=p_owner AND r.input_sha256=p_input_sha256;
  IF FOUND THEN RETURN QUERY SELECT j.id,j.status,false; RETURN; END IF;
  RETURN QUERY SELECT NULL::uuid,'owner_busy'::text,false;
END; $fn$;

CREATE FUNCTION public.nx_render_claim(p_job uuid)
RETURNS TABLE(job_id uuid,owner_id uuid,input_sha256 text,lease_token uuid,lease_until timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $fn$
BEGIN
  -- Serialise claims only; bound simultaneous active leases globally. Never
  -- reassume an expired lease without operator reconciliation. Each task can
  -- claim only its own supplied job and must exit if no row is returned.
  PERFORM pg_catalog.pg_advisory_xact_lock(72770101,1);
  IF (SELECT count(*) FROM public.nx_render_jobs r WHERE r.status='running')>=2 THEN RETURN; END IF;
  RETURN QUERY UPDATE public.nx_render_jobs r
    SET status='running',lease_token=gen_random_uuid(),lease_until=clock_timestamp()+interval '10 minutes',updated_at=clock_timestamp()
    WHERE r.id=p_job AND r.status='queued' AND r.created_at>clock_timestamp()-interval '30 minutes'
    RETURNING r.id,r.owner_id,r.input_sha256,r.lease_token,r.lease_until;
END; $fn$;

CREATE FUNCTION public.nx_render_status(p_owner uuid,p_job uuid)
RETURNS TABLE(job_id uuid,job_status text,result_object text,result_sha256 text,result_bytes integer,error_code text,updated_at timestamptz)
LANGUAGE sql SECURITY DEFINER SET search_path='' AS $fn$
  SELECT r.id,r.status,r.result_object,r.result_sha256,r.result_bytes,r.error_code,r.updated_at
  FROM public.nx_render_jobs r WHERE r.owner_id=p_owner AND r.id=p_job
$fn$;

CREATE FUNCTION public.nx_render_complete(p_job uuid,p_lease uuid,p_result_sha256 text,p_result_bytes integer)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $fn$
DECLARE done_id uuid;
BEGIN
  IF p_result_sha256 IS NULL OR p_result_sha256 !~ '^[0-9a-f]{64}$' OR p_result_bytes IS NULL OR p_result_bytes NOT BETWEEN 1 AND 52428800 THEN RETURN false; END IF;
  -- Trusted coordinator calls only AFTER verifying/uploading the output, using
  -- create-only storage at the owner/job/lease-scoped key derived below.
  UPDATE public.nx_render_jobs r SET status='succeeded',result_sha256=p_result_sha256,result_bytes=p_result_bytes,
      result_object=r.owner_id::text||'/native-render/'||r.id::text||'/'||r.lease_token::text||'.mp4',
      lease_token=NULL,lease_until=NULL,updated_at=clock_timestamp()
    WHERE r.id=p_job AND r.status='running' AND r.lease_token=p_lease AND r.lease_until>clock_timestamp()
    RETURNING r.id INTO done_id;
  RETURN FOUND;
END; $fn$;

CREATE FUNCTION public.nx_render_fail(p_job uuid,p_lease uuid,p_error text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $fn$
DECLARE done_id uuid;
BEGIN
  IF p_error IS NULL OR p_error NOT IN ('input_invalid','render_failed','storage_failed') THEN RETURN false; END IF;
  UPDATE public.nx_render_jobs r SET status='failed',error_code=p_error,lease_token=NULL,lease_until=NULL,updated_at=clock_timestamp()
    WHERE r.id=p_job AND r.status='running' AND r.lease_token=p_lease AND r.lease_until>clock_timestamp()
    RETURNING r.id INTO done_id;
  RETURN FOUND;
END; $fn$;

CREATE FUNCTION public.nx_render_expire()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $fn$
DECLARE changed integer;
BEGIN
  -- No retry or re-enqueue here. A reconciler must ensure execution and storage
  -- are reconciled; expired tasks can no longer publish a result.
  UPDATE public.nx_render_jobs r SET status='failed',error_code=CASE WHEN r.status='running' THEN 'lease_expired' ELSE 'dispatch_expired' END,
    lease_token=NULL,lease_until=NULL,updated_at=clock_timestamp()
    WHERE (r.status='running' AND r.lease_until<=clock_timestamp()) OR (r.status='queued' AND r.created_at<=clock_timestamp()-interval '30 minutes');
  GET DIAGNOSTICS changed=ROW_COUNT; RETURN changed;
END; $fn$;

REVOKE ALL ON FUNCTION public.nx_render_enqueue(uuid,text),public.nx_render_claim(uuid),public.nx_render_status(uuid,uuid),public.nx_render_complete(uuid,uuid,text,integer),public.nx_render_fail(uuid,uuid,text),public.nx_render_expire() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.nx_render_enqueue(uuid,text),public.nx_render_claim(uuid),public.nx_render_status(uuid,uuid),public.nx_render_complete(uuid,uuid,text,integer),public.nx_render_fail(uuid,uuid,text),public.nx_render_expire() TO service_role;
NOTIFY pgrst,'reload schema';
COMMIT;
