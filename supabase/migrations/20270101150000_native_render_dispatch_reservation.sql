-- Candidate only; do not apply until dispatch/ASR gates pass.
-- One durable reservation per job; uncertainty is retained, never retried blindly.
BEGIN;
ALTER TABLE public.nx_render_jobs
  ADD COLUMN dispatch_reserved_at timestamptz,
  ADD COLUMN dispatch_operation text CHECK (dispatch_operation ~ '^projects/(nexora-motion|887485203077)/locations/us-central1/operations/[A-Za-z0-9_-]{1,200}$'),
  ADD CONSTRAINT nx_render_dispatch_operation_reserved CHECK (dispatch_operation IS NULL OR dispatch_reserved_at IS NOT NULL);

CREATE FUNCTION public.nx_render_reserve_dispatch(p_owner uuid,p_job uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $fn$
DECLARE reserved uuid;
BEGIN
  -- Same lock as claim; reserve capacity BEFORE starting a billable task.
  PERFORM pg_catalog.pg_advisory_xact_lock(72770101,1);
  IF (SELECT count(*) FROM public.nx_render_jobs r WHERE r.status='running' OR (r.status='queued' AND r.dispatch_reserved_at IS NOT NULL))>=2 THEN RETURN false; END IF;
  UPDATE public.nx_render_jobs r SET dispatch_reserved_at=clock_timestamp()
    WHERE r.id=p_job AND r.owner_id=p_owner AND r.status='queued' AND r.dispatch_reserved_at IS NULL
      AND r.created_at>clock_timestamp()-interval '30 minutes'
    RETURNING r.id INTO reserved;
  RETURN FOUND;
END; $fn$;

-- From this migration onward a worker may claim only a reserved job.
-- The same transaction lock serializes reservation and claim. Converting
-- one reserved queued row into one running row preserves logical capacity.
CREATE OR REPLACE FUNCTION public.nx_render_claim(p_job uuid)
RETURNS TABLE(job_id uuid,owner_id uuid,input_sha256 text,lease_token uuid,lease_until timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $fn$
BEGIN
  PERFORM pg_catalog.pg_advisory_xact_lock(72770101,1);
  IF (SELECT count(*) FROM public.nx_render_jobs r WHERE r.status='running')>=2 THEN RETURN; END IF;
  RETURN QUERY UPDATE public.nx_render_jobs r
    SET status='running',lease_token=gen_random_uuid(),lease_until=clock_timestamp()+interval '10 minutes',updated_at=clock_timestamp()
    WHERE r.id=p_job AND r.status='queued' AND r.dispatch_reserved_at IS NOT NULL
      AND r.created_at>clock_timestamp()-interval '30 minutes'
    RETURNING r.id,r.owner_id,r.input_sha256,r.lease_token,r.lease_until;
END; $fn$;
-- Preserve the pre-existing RPC signature and minimum privilege boundary.
REVOKE ALL ON FUNCTION public.nx_render_claim(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.nx_render_claim(uuid) TO service_role;

CREATE FUNCTION public.nx_render_record_dispatch(p_owner uuid,p_job uuid,p_operation text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $fn$
DECLARE recorded uuid;
BEGIN
  IF p_operation IS NULL OR p_operation !~ '^projects/(nexora-motion|887485203077)/locations/us-central1/operations/[A-Za-z0-9_-]{1,200}$' THEN RETURN false; END IF;
  UPDATE public.nx_render_jobs r SET dispatch_operation=p_operation
    WHERE r.id=p_job AND r.owner_id=p_owner AND r.dispatch_reserved_at IS NOT NULL AND r.dispatch_operation IS NULL
    RETURNING r.id INTO recorded;
  RETURN FOUND;
END; $fn$;

REVOKE ALL ON FUNCTION public.nx_render_reserve_dispatch(uuid,uuid),public.nx_render_record_dispatch(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.nx_render_reserve_dispatch(uuid,uuid),public.nx_render_record_dispatch(uuid,uuid,text) TO service_role;
NOTIFY pgrst,'reload schema';
COMMIT;
