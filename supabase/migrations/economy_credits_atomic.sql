-- Additive, service-only economy bookkeeping. No legacy balance changes.
begin;
create or replace function public.nx_economy_reserve(p_user_id uuid,p_run text,p_step text,p_hash text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  v_amount integer;
  v_balance integer;
  v_rows integer;
  v_ref text := 'nxeco:'||p_user_id::text||':'||p_run||':'||p_step||':debit';
begin
  if p_user_id is null or p_run is null or p_run !~ '^eco:[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
     or p_hash is null or p_hash !~ '^[a-f0-9]{64}$' or p_step not in ('eco_video','eco_voice') or p_step is null then
    raise exception 'invalid reserve';
  end if;
  v_amount := case when p_step='eco_video' then 3 else 1 end;
  if p_step='eco_voice' and not exists(select 1 from public.nx_v5_jobs where user_id=p_user_id and client_run=p_run and step='eco_video' and state='submitted') then
    return jsonb_build_object('ok',false,'reason','prerequisite');
  end if;
  insert into public.nx_v5_jobs(user_id,client_run,step,state,regen_token,charged)
    values(p_user_id,p_run,p_step,'reserved',p_hash,v_amount)
    on conflict(user_id,client_run,step) do nothing;
  get diagnostics v_rows = row_count;
  if v_rows=0 then return jsonb_build_object('ok',false,'reason','duplicate'); end if;
  update public.profiles set credits=credits-v_amount where id=p_user_id and credits>=v_amount returning credits into v_balance;
  if not found then
    delete from public.nx_v5_jobs where user_id=p_user_id and client_run=p_run and step=p_step;
    return jsonb_build_object('ok',false,'reason','insufficient');
  end if;
  insert into public.credit_ledger(user_id,delta,balance_after,task,description,reference_id)
    values(p_user_id,-v_amount,v_balance,p_step,'Produção econômica 10s',v_ref);
  return jsonb_build_object('ok',true,'charged',v_amount,'newBalance',v_balance);
end;
$$;
create or replace function public.nx_economy_refund(p_user_id uuid,p_run text,p_step text,p_hash text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  v_job public.nx_v5_jobs%rowtype;
  v_balance integer;
  v_ref text := 'nxeco:'||p_user_id::text||':'||p_run||':'||p_step;
begin
  select * into v_job from public.nx_v5_jobs where user_id=p_user_id and client_run=p_run and step=p_step for update;
  if not found or v_job.state is distinct from 'reserved' or v_job.regen_token is distinct from p_hash
     or coalesce(v_job.charged,0)<=0 or not exists(select 1 from public.credit_ledger where user_id=p_user_id and reference_id=v_ref||':debit' and delta=-v_job.charged) then
    return jsonb_build_object('ok',false,'reason','not_reserved');
  end if;
  update public.profiles set credits=coalesce(credits,0)+v_job.charged where id=p_user_id returning credits into v_balance;
  if not found then raise exception 'profile missing'; end if;
  insert into public.credit_ledger(user_id,delta,balance_after,task,description,reference_id)
    values(p_user_id,v_job.charged,v_balance,p_step||'_refund','Rejeição confirmada pelo provedor',v_ref||':refund');
  update public.nx_v5_jobs set state='failed',charged=0,updated_at=now() where user_id=p_user_id and client_run=p_run and step=p_step;
  return jsonb_build_object('ok',true,'refunded',v_job.charged,'newBalance',v_balance);
end;
$$;
revoke all on function public.nx_economy_reserve(uuid,text,text,text) from public,anon,authenticated;
revoke all on function public.nx_economy_refund(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.nx_economy_reserve(uuid,text,text,text) to service_role;
grant execute on function public.nx_economy_refund(uuid,text,text,text) to service_role;
commit;
