#!/usr/bin/env bash
# Emitir para psql -X -v ON_ERROR_STOP=1. Sem opção, sempre desfaz.
set -euo pipefail
cd "$(dirname "$0")/.."
end=rollback
case ${1:-check} in
 check) ;;
 staging)
   [[ ${NX_STAGE_REF:-} =~ ^[a-z0-9]{20}$ && ${NX_PROD_REF:-} =~ ^[a-z0-9]{20}$ && $NX_STAGE_REF != "$NX_PROD_REF" ]]
   [[ ${PGHOST:-} == "db.$NX_STAGE_REF.supabase.co" && ${PGSSLMODE:-} == verify-full ]]
   end=commit ;;
 *) exit 2 ;;
esac
emit(){
cat <<'SQL'
\set ON_ERROR_STOP on
begin;
set local lock_timeout='3s';
set local statement_timeout='30s';
select pg_advisory_xact_lock(101, 101);
do $$
begin
 if to_regclass('public.nx_submissions') is not null
 or to_regclass('public.nx_renders') is not null
 or exists(select from storage.buckets where id='nx-private' or name='nx-private')
 then raise exception 'V10.1 existente ou parcial. Revisar antes de continuar.'; end if;
 if not (select relrowsecurity from pg_class where oid='storage.objects'::regclass)
 or exists(select from pg_policies where schemaname='storage' and tablename='objects' and permissive='PERMISSIVE')
 then raise exception 'Revisar RLS e políticas de Storage em ambiente isolado.'; end if;
end $$;
SQL
for f in supabase/nx_v5_jobs.sql supabase/nx_v101.sql; do
  [[ $(grep -Eic '^(begin|commit);' "$f") == 2 ]]
  sed '/^begin;$/d; /^commit;$/d' "$f"
  echo
done
cat <<'SQL'
do $$
begin
 if not exists(select from storage.buckets where id='nx-private' and public is false)
 or has_function_privilege('authenticated','public.nx_claim_render()','execute')
 or not has_function_privilege('service_role','public.nx_claim_render()','execute')
 or has_table_privilege('anon','public.nx_submissions','select')
 or not has_table_privilege('service_role','public.nx_v5_jobs','insert')
 then raise exception 'Privilégios incorretos'; end if;
end $$;
SQL
echo "$end;"
}
if [[ $end == commit ]]; then
  export PGDATABASE=postgres PGCONNECT_TIMEOUT=10
  emit | psql -X -w -v ON_ERROR_STOP=1
else
  emit
fi
