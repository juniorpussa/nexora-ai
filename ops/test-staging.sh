#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
pg=$(docker run --rm -d --network none -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17-alpine)
trap 'docker stop "$pg" >/dev/null' EXIT
sql(){ docker exec -i "$pg" psql -XqAt -U postgres -v ON_ERROR_STOP=1; }
for i in {1..40}; do docker exec "$pg" pg_isready -h localhost -U postgres >/dev/null && break; sleep 1; done
sql <<'SQL'
create role anon; create role authenticated; create role service_role bypassrls;
alter default privileges in schema public grant all on tables to anon,authenticated,service_role;
alter default privileges in schema public grant execute on functions to anon,authenticated,service_role;
create schema auth; create schema storage;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint);
create table storage.objects(bucket_id text,name text);
alter table storage.objects enable row level security;
create function storage.foldername(text) returns text[] language sql as $$select string_to_array($1,'/')$$;
grant usage on schema storage,auth to authenticated,service_role;
grant insert,select,update,delete on storage.objects to authenticated;
SQL
sql < supabase/staging_v101.sql
a=11111111-1111-1111-1111-111111111111
b=22222222-2222-2222-2222-222222222222
expect(){
 local result
 result=$(sql <<< "$1")
 [[ $result == "$2" ]] || { echo "Esperado $2, recebido $result"; exit 1; }
}
deny(){
 local result
 if result=$(sql <<< "$1" 2>&1); then echo "Acesso indevido $1"; exit 1; fi
 grep -Eq 'permission denied|row-level security' <<< "$result" || { echo "$result"; exit 1; }
}
svc='set role service_role;'
alice="set role authenticated; set test.uid='$a';"
bob="set role authenticated; set test.uid='$b';"
sql <<< "insert into auth.users values('$a'),('$b'); $svc insert into profiles(id) select '$a'::uuid union all select '$b'::uuid;"
debit="$svc select * from deduct_credits('$a',3,'render','teste','ref1');"
expect "$debit" 't|1'
expect "$debit" 't|1'
expect "$svc select * from deduct_credits('$a',2,'render','teste','ref2')" 'f|1'
expect "$svc select * from add_credits('$a',3,'refund','teste','ref3')" 't|4'
expect "$alice select count(*) from credit_ledger" 2
expect "$bob select count(*) from credit_ledger" 0
expect "$bob select count(*) from profiles" 1
deny "$alice update profiles set credits=900"
deny "$alice select * from add_credits('$a',99,'hack','','ref')"
deny "$alice select * from nx_submissions"
deny "set role anon; select * from profiles"
echo 'OK créditos, repetição, insuficiência, estorno e RLS'
sql <<< "$alice insert into storage.objects values('nx-private','$a/products/item.json'),('nx-private','$a/input/job/plan.json'); insert into nx_renders(id) values('$a');"
expect "$alice select count(*) from storage.objects" 2
expect "$bob select count(*) from storage.objects" 0
deny "$bob insert into storage.objects values('nx-private','$a/products/x.json')"
deny "$alice insert into storage.objects values('nx-private','$a/output/x.mp4')"
expect "$bob select count(*) from nx_renders" 0
deny "$alice update nx_renders set state='done'"
deny "$alice select * from nx_claim_render()"
expect "$svc select state,attempts from nx_claim_render()" 'running|1'
expect "$svc select count(*) from nx_claim_render()" 0
sql <<< "$svc update nx_renders set lease_until=now()-interval '1 minute'"
expect "$svc select state,attempts from nx_claim_render()" 'running|2'
echo 'OK biblioteca, isolamento, reserva exclusiva e recuperação'
if result=$(sql < supabase/staging_v101.sql 2>&1); then exit 1; fi
grep -q 'Inicialização exclusiva' <<< "$result"
expect "$alice select count(*) from credit_ledger" 2
echo 'OK reaplicação bloqueada sem perda de dados'
