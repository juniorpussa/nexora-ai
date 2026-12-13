#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
pg=$(docker run --rm -d --network none -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17-alpine)
trap 'docker stop "$pg" >/dev/null' EXIT
run(){ docker exec -i "$pg" "$@"; }
sql(){ run psql -X -q -U postgres -v ON_ERROR_STOP=1 -d "$1" -At; }
for i in {1..45}; do run pg_isready -h localhost -U postgres >/dev/null && break; sleep 1; done
sql postgres <<'SQL'
create role anon; create role authenticated; create role service_role bypassrls;
create database source; create database restored;
SQL
sql source <<'SQL'
create schema auth; create schema storage;
create table auth.users(id uuid primary key, encrypted_password text);
create table auth.identities(user_id uuid references auth.users,provider text);
insert into auth.users values(gen_random_uuid(),'synthetic');
insert into auth.identities select id,'email' from auth.users;
create function auth.uid() returns uuid language sql as $$select null::uuid$$;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint);
create table storage.objects(bucket_id text,name text);
alter table storage.objects enable row level security;
create function storage.foldername(text) returns text[] language sql as $$select string_to_array($1,'/')$$;
create table profiles as select id,37 as credits from auth.users;
create table credit_ledger as select id,37 as delta from auth.users;
SQL
sql source < supabase/nx_v5_jobs.sql
echo "insert into nx_v5_jobs(user_id,client_run,step,state) select id,'run','video','done' from auth.users;" | sql source
fingerprint(){
 for t in auth.users auth.identities profiles credit_ledger nx_v5_jobs; do
   echo "select md5(row_to_json(t)::text) from $t t order by 1;"
 done | sql "$1" | sha256sum
}
before=$(fingerprint source)
run pg_dump -U postgres -Fc source | run pg_restore -U postgres -1 -d restored
[[ $(fingerprint restored) == "$before" ]]
echo 'OK pg_dump + pg_restore e cinco tabelas'
ops/migration.sh | sql restored
[[ $(echo "select to_regclass('public.nx_renders') is null" | sql restored) == t ]]
echo 'OK rollback padrão'
echo 'revoke insert on nx_v5_jobs from service_role; create function nx_claim_render() returns int language sql as $$select 1$$;' | sql restored
if ops/migration.sh | sql restored; then exit 1; fi
[[ $(echo "select not has_table_privilege('service_role','nx_v5_jobs','insert') and not exists(select from storage.buckets)" | sql restored) == t ]]
echo 'OK erro intencional reverteu concessão e bucket'
echo 'drop function nx_claim_render()' | sql restored
ops/migration.sh | sed 's/^rollback;$/commit;/' | sql restored
[[ $(fingerprint restored) == "$before" ]]
[[ $(echo "select count(*) from storage.buckets where public is false" | sql restored) == 1 ]]
echo 'OK commit preservou usuários, identidades, créditos, ledger e jobs'
if ops/migration.sh | sql restored; then exit 1; fi
echo 'OK reaplicação recusada'
