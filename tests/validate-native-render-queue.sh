#!/usr/bin/env bash
# Local disposable Postgres integration test. No cloud APIs or production data.
set -Eeuo pipefail
cd "$(dirname "$0")"
if [[ -f ../supabase/migrations/20270101123000_native_render_queue.sql ]]; then
  root="$(cd .. && pwd -P)"
  migration=/nx/supabase/migrations/20270101123000_native_render_queue.sql
  regression=/nx/tests/native-render-queue.sql
else
  echo 'Execute a partir da pasta tests do pacote NEXORA.' >&2; exit 1
fi
command -v docker >/dev/null
image=postgres:16-alpine
# The only external request is downloading the official Postgres test image if absent.
docker image inspect "$image" >/dev/null 2>&1 || docker pull "$image"
script=$(cat <<'IN_CONTAINER'
  work=$(mktemp -d)
  trap "pg_ctl -D \"$work/data\" -m fast stop >/dev/null 2>&1 || true; rm -rf \"$work\"" EXIT
  initdb -D "$work/data" -A trust --no-locale >/dev/null
  # Unix socket only; no TCP, no host ports and no persistent volume.
  pg_ctl -D "$work/data" -l "$work/postgres.log" -o "-k $work -c listen_addresses=" -w start >/dev/null
  export PGHOST="$work" PGDATABASE=postgres PGUSER=postgres
  psql -X -v ON_ERROR_STOP=1 -q <<SQL
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN BYPASSRLS;
CREATE TABLE public.profiles (id uuid PRIMARY KEY);
INSERT INTO public.profiles VALUES
  ('00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000002'),
  ('00000000-0000-4000-8000-000000000003');
SQL
  psql -X -v ON_ERROR_STOP=1 -f "$1"
  psql -X -v ON_ERROR_STOP=1 -f "$2"
  # Parallel independent sessions using the actual service role. Two attempts
  # enqueue the same input and must return one identical job.
  for slot in 1 2; do
    psql -X -v ON_ERROR_STOP=1 -Atq >"$work/enqueue-$slot" <<SQL &
SET ROLE service_role;
SELECT job_id FROM public.nx_render_enqueue('00000000-0000-4000-8000-000000000001',repeat('e',64));
SQL
    if [ "$slot" = 1 ]; then p1=$!; else p2=$!; fi
  done
  wait "$p1"; wait "$p2"
  cmp "$work/enqueue-1" "$work/enqueue-2"
  test -s "$work/enqueue-1"
  # Start three jobs, claim concurrently as service_role; exactly two can run.
  psql -X -v ON_ERROR_STOP=1 -Atq >"$work/ids" <<SQL
SET ROLE service_role;
SELECT job_id FROM public.nx_render_enqueue('00000000-0000-4000-8000-000000000001',repeat('e',64));
SELECT job_id FROM public.nx_render_enqueue('00000000-0000-4000-8000-000000000002',repeat('e',64));
SELECT job_id FROM public.nx_render_enqueue('00000000-0000-4000-8000-000000000003',repeat('e',64));
SQL
  test "$(wc -l < "$work/ids")" -eq 3
  slot=0; pids=""
  while IFS= read -r id; do
    slot=$((slot+1))
    psql -X -v ON_ERROR_STOP=1 -Atq -v id="$id" >"$work/claim-$slot" <<SQL &
SET ROLE service_role;
SELECT job_id FROM public.nx_render_claim(:'id');
SQL
    pids="$pids $!"
  done < "$work/ids"
  for pid in $pids; do wait "$pid"; done
  test "$(cat "$work"/claim-* | wc -l)" -eq 2
  test "$(psql -X -Atq -c "SELECT count(*) FROM public.nx_render_jobs WHERE status='running'")" -eq 2
  echo NEXORA_NATIVE_QUEUE_POSTGRES_OK
IN_CONTAINER
)
docker run --rm --network none --user postgres -v "$root:/nx:ro" --entrypoint sh "$image" -ec "$script" -- "$migration" "$regression"
