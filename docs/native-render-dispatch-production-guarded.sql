-- Executar apenas no Supabase de produção nexora-ai (yrpadvybfhqwgdtcsxas).
-- Gate: PT/EN/ES e concorrência PostgreSQL aprovados em 02/01/2027.
-- Evidência Cloud Shell 13:05 BRT: NATIVE_RENDER_DISPATCH_SQL_OK,
-- NEXORA_DISPATCH_RESERVATION_CONCURRENCY_OK, NEXORA_DISPATCH_RESERVATION_POSTGRES_OK.
-- Reserva lógica máxima de dois slots; não é teto físico de gastos.
-- Guardas adicionais revisadas estaticamente, ainda não executadas no Supabase.
-- Sem criação de jobs, alteração de créditos, narração ou publicação do site.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '45s';
LOCK TABLE public.nx_render_jobs IN ACCESS EXCLUSIVE MODE NOWAIT;
DO $guard$
DECLARE p regprocedure; r text;
BEGIN
  IF EXISTS (SELECT 1 FROM public.nx_render_jobs) THEN
    RAISE EXCEPTION 'NEXORA_BLOQUEADO: fila nao vazia; nao execute novamente sem revisao';
  END IF;
  IF NOT COALESCE((SELECT relrowsecurity FROM pg_class WHERE oid='public.nx_render_jobs'::regclass), false) THEN
    RAISE EXCEPTION 'NEXORA_BLOQUEADO: RLS da fila inativo';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id='nexora-private-media' AND public IS FALSE) THEN
    RAISE EXCEPTION 'NEXORA_BLOQUEADO: armazenamento privado indisponivel';
  END IF;
  FOREACH r IN ARRAY ARRAY['anon','authenticated','service_role'] LOOP
    IF has_table_privilege(r,'public.nx_render_jobs','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
      OR has_any_column_privilege(r,'public.nx_render_jobs','SELECT,INSERT,UPDATE,REFERENCES') THEN
      RAISE EXCEPTION 'NEXORA_BLOQUEADO: acesso direto a fila por %',r;
    END IF;
  END LOOP;
  FOREACH p IN ARRAY ARRAY[
    to_regprocedure('public.nx_render_enqueue(uuid,text)'),
    to_regprocedure('public.nx_render_claim(uuid)'),
    to_regprocedure('public.nx_render_status(uuid,uuid)'),
    to_regprocedure('public.nx_render_complete(uuid,uuid,text,integer)'),
    to_regprocedure('public.nx_render_fail(uuid,uuid,text)'),
    to_regprocedure('public.nx_render_expire()')
  ] LOOP
    IF p IS NULL OR NOT COALESCE((SELECT prosecdef FROM pg_proc WHERE oid=p::oid),false)
      OR has_function_privilege('anon',p::oid,'EXECUTE')
      OR has_function_privilege('authenticated',p::oid,'EXECUTE')
      OR NOT has_function_privilege('service_role',p::oid,'EXECUTE') THEN
      RAISE EXCEPTION 'NEXORA_BLOQUEADO: RPC ausente ou com permissao divergente: %',p;
    END IF;
  END LOOP;
  IF EXISTS(SELECT 1 FROM pg_attribute WHERE attrelid='public.nx_render_jobs'::regclass AND NOT attisdropped AND attname IN ('dispatch_reserved_at','dispatch_operation'))
    OR EXISTS(SELECT 1 FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname IN ('nx_render_reserve_dispatch','nx_render_record_dispatch')) THEN
    RAISE EXCEPTION 'NEXORA_BLOQUEADO: reserva ja presente ou instalacao parcial';
  END IF;
END; $guard$;

-- Corpo da migracao aprovada (inalterado).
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

-- Post-condições antes do COMMIT: qualquer falha desfaz a transação inteira.
DO $verify$
DECLARE p regprocedure;
BEGIN
  FOREACH p IN ARRAY ARRAY[
    to_regprocedure('public.nx_render_reserve_dispatch(uuid,uuid)'),
    to_regprocedure('public.nx_render_record_dispatch(uuid,uuid,text)'),
    to_regprocedure('public.nx_render_claim(uuid)')
  ] LOOP
    IF p IS NULL OR NOT COALESCE((SELECT prosecdef FROM pg_proc WHERE oid=p::oid),false)
      OR has_function_privilege('anon',p::oid,'EXECUTE')
      OR has_function_privilege('authenticated',p::oid,'EXECUTE')
      OR NOT has_function_privilege('service_role',p::oid,'EXECUTE') THEN
      RAISE EXCEPTION 'NEXORA_BLOQUEADO: verificacao final RPC %',p;
    END IF;
  END LOOP;
  IF (SELECT count(*) FROM pg_attribute WHERE attrelid='public.nx_render_jobs'::regclass AND NOT attisdropped AND attname IN ('dispatch_reserved_at','dispatch_operation')) <> 2 THEN
    RAISE EXCEPTION 'NEXORA_BLOQUEADO: colunas esperadas ausentes';
  END IF;
  IF EXISTS(SELECT 1 FROM public.nx_render_jobs) THEN
    RAISE EXCEPTION 'NEXORA_BLOQUEADO: fila nao vazia';
  END IF;
END; $verify$;
COMMIT;
-- Consulta real pós-commit, não apenas uma mensagem fixa.
SELECT CASE WHEN
 (SELECT count(*) FROM pg_attribute WHERE attrelid='public.nx_render_jobs'::regclass AND NOT attisdropped AND attname IN ('dispatch_reserved_at','dispatch_operation'))=2
 AND to_regprocedure('public.nx_render_reserve_dispatch(uuid,uuid)') IS NOT NULL
 AND to_regprocedure('public.nx_render_record_dispatch(uuid,uuid,text)') IS NOT NULL
 AND COALESCE((SELECT relrowsecurity FROM pg_class WHERE oid='public.nx_render_jobs'::regclass),false)
 THEN 'NEXORA_DISPATCH_PRODUCAO_OK' ELSE 'NEXORA_DISPATCH_PRODUCAO_PENDENTE' END AS resultado;
