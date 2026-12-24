-- NEXORA: staging opt-in. Reuses the existing USD ledger; no data deletion.
begin;
create or replace function public.nx_v5_budget_snapshot(p_user uuid, p_run text)
returns jsonb language sql security invoker set search_path = '' as $$
  with entries as (
    select user_id, pg_catalog.regexp_match(step, '^u[a-z0-9]+\|([a-z0-9_]+)\|([a-f0-9]{0,8})\|([0-9]{1,4})$') as m
      from public.nx_v5_jobs where client_run = 'usdpool' and state <> 'failed'
  )
  select pg_catalog.jsonb_build_object(
    'pool_cents', coalesce(sum(m[3]::bigint), 0),
    'run_cents', coalesce(sum(m[3]::bigint) filter (where user_id = p_user and m[2] = p_run), 0),
    'unparsed', count(*) filter (where m is null))
  from entries;
$$;
create or replace function public.nx_v5_budget_reserve(p_user uuid, p_run text, p_key text, p_cost integer, p_pool integer, p_run_cap integer)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare s jsonb; m text[]; pool bigint; run_total bigint;
begin
  if p_user is null or p_run is null or p_run !~ '^[a-f0-9]{8}$' or p_key is null or length(p_key)>40
    or p_cost is null or p_cost<1 or p_cost>9999 or p_pool is null or p_pool<0 or p_run_cap is null or p_run_cap<0 then
    return jsonb_build_object('ok',false,'why','invalid');
  end if;
  m := pg_catalog.regexp_match(p_key, '^u[a-z0-9]+\|([a-z0-9_]+)\|([a-f0-9]{8})\|([0-9]{1,4})$');
  if m is null or m[2]<>p_run or m[3]::integer<>p_cost then
    return jsonb_build_object('ok',false,'why','invalid');
  end if;
  -- Serialize reservations across users. No client input can choose this lock.
  perform pg_catalog.pg_advisory_xact_lock(784125067::bigint);
  s := public.nx_v5_budget_snapshot(p_user,p_run);
  pool := (s->>'pool_cents')::bigint;
  run_total := (s->>'run_cents')::bigint;
  if (s->>'unparsed')::bigint<>0 then return s || jsonb_build_object('ok',false,'why','ledger'); end if;
  if pool+p_cost>p_pool or run_total+p_cost>p_run_cap then return s || jsonb_build_object('ok',false,'why','budget'); end if;
  -- Never upsert: duplicate key must not approve another attempt.
  insert into public.nx_v5_jobs(user_id,client_run,step,state) values(p_user,'usdpool',p_key,'reserved')
    on conflict (user_id,client_run,step) do nothing;
  if not found then return s || jsonb_build_object('ok',false,'why','duplicate'); end if;
  return jsonb_build_object('ok',true,'pool_cents',pool+p_cost,'run_cents',run_total+p_cost);
end;
$$;
revoke all on function public.nx_v5_budget_snapshot(uuid,text) from public,anon,authenticated;
revoke all on function public.nx_v5_budget_reserve(uuid,text,text,integer,integer,integer) from public,anon,authenticated;
grant execute on function public.nx_v5_budget_snapshot(uuid,text) to service_role;
grant execute on function public.nx_v5_budget_reserve(uuid,text,text,integer,integer,integer) to service_role;
commit;
