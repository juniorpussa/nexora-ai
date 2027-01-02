#!/usr/bin/env bash
# Disposable PostgreSQL only. No Supabase/cloud project/credentials.
set -Eeuo pipefail
cd "$(dirname "$0")"
root="$(cd .. && pwd -P)"
command -v docker >/dev/null
image=postgres:16-alpine
docker image inspect "$image" >/dev/null 2>&1 || docker pull "$image"
script=$(cat <<'IN_CONTAINER'
set -eu
work=$(mktemp -d)
trap 'pg_ctl -D "$work/data" -m fast stop >/dev/null 2>&1 || true; rm -rf "$work"' EXIT
initdb -D "$work/data" -A trust --no-locale >/dev/null
pg_ctl -D "$work/data" -l "$work/postgres.log" -o "-k $work -c listen_addresses=" -w start >/dev/null
export PGHOST="$work" PGDATABASE=postgres PGUSER=postgres
psql -X -v ON_ERROR_STOP=1 -q <<'SQL'
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN BYPASSRLS;
CREATE TABLE public.profiles (id uuid PRIMARY KEY);
INSERT INTO public.profiles VALUES
 ('00000000-0000-4000-8000-000000000001'),
 ('00000000-0000-4000-8000-000000000002'),
 ('00000000-0000-4000-8000-000000000003');
SQL
psql -X -v ON_ERROR_STOP=1 -f /nx/supabase/migrations/20270101123000_native_render_queue.sql
psql -X -v ON_ERROR_STOP=1 -f /nx/supabase/migrations/20270101150000_native_render_dispatch_reservation.sql
psql -X -v ON_ERROR_STOP=1 -f /nx/tests/native-render-dispatch-reservation.sql
# Baseline queue migration is only a prerequisite; no previous regression repeated.
for suffix in 1 2 3; do
  owner="00000000-0000-4000-8000-00000000000$suffix"
  job=$(psql -X -v ON_ERROR_STOP=1 -Atq -v owner="$owner" <<'SQL'
SET ROLE service_role;
SELECT job_id FROM public.nx_render_enqueue(:'owner',repeat('e',64));
SQL
)
  test -n "$job"
  printf '%s|%s\n' "$owner" "$job" >>"$work/jobs"
done
# First prove that even the service role cannot start a task without reservation.
unreserved=$(cut -d'|' -f2 "$work/jobs" | head -n1)
test -z "$(psql -X -v ON_ERROR_STOP=1 -Atq -v job="$unreserved" <<'SQL'
SET ROLE service_role;
SELECT job_id FROM public.nx_render_claim(:'job');
SQL
)"
# Six parallel reservations: two attempts per job, across three owners.
# Exactly two successful reservations, no duplicate and no third capacity slot.
n=0
pids=""
while IFS='|' read -r owner job; do
  for repeat_slot in 1 2; do
    n=$((n+1))
    psql -X -v ON_ERROR_STOP=1 -Atq -v owner="$owner" -v job="$job" >"$work/reservation-$n" <<'SQL' &
SET ROLE service_role;
SELECT public.nx_render_reserve_dispatch(:'owner',:'job');
SQL
    pids="$pids $!"
  done
done <"$work/jobs"
for pid in $pids; do wait "$pid"; done
test "$(cat "$work"/reservation-* | grep -c '^t$')" -eq 2
test "$(psql -X -Atq -c "SELECT count(*) FROM public.nx_render_jobs WHERE dispatch_reserved_at IS NOT NULL")" -eq 2
# Race every job twice; only the two reserved tasks may claim, each once.
n=0
pids=""
while IFS='|' read -r owner job; do
  for repeat_slot in 1 2; do
    n=$((n+1))
    psql -X -v ON_ERROR_STOP=1 -Atq -v job="$job" >"$work/claim-$n" <<'SQL' &
SET ROLE service_role;
SELECT job_id FROM public.nx_render_claim(:'job');
SQL
    pids="$pids $!"
  done
done <"$work/jobs"
for pid in $pids; do wait "$pid"; done
test "$(cat "$work"/claim-* | wc -l)" -eq 2
test "$(cat "$work"/claim-* | sort -u | wc -l)" -eq 2
test "$(psql -X -Atq -c "SELECT count(*) FROM public.nx_render_jobs WHERE status='running'")" -eq 2
test "$(psql -X -Atq -c "SELECT count(*) FROM public.nx_render_jobs WHERE status='running' AND dispatch_reserved_at IS NULL")" -eq 0
echo NEXORA_DISPATCH_RESERVATION_CONCURRENCY_OK
IN_CONTAINER
)
docker run --rm --network none --user postgres -v "$root:/nx:ro" --entrypoint sh "$image" -ec "$script"
echo NEXORA_DISPATCH_RESERVATION_POSTGRES_OK
