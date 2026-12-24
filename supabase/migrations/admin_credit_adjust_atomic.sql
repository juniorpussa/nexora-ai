-- Homologação primeiro; não aplicar em produção sem validar esquema, privilégios e backup.
begin;
create table if not exists public.nx_admin_credit_adjustments (
  operation_id uuid primary key,
  actor_id uuid not null,
  target_id uuid not null,
  amount integer not null check (amount between -100000 and 100000 and amount <> 0),
  description text not null check (char_length(description) between 1 and 240),
  plan_name text check (char_length(plan_name) between 1 and 80),
  balance_after integer not null check (balance_after >= 0),
  created_at timestamptz not null default now()
);
alter table public.nx_admin_credit_adjustments enable row level security;
alter table public.nx_admin_credit_adjustments force row level security;
revoke all on public.nx_admin_credit_adjustments from public, anon, authenticated, service_role;
grant select, insert on public.nx_admin_credit_adjustments to service_role;

create or replace function public.nx_admin_adjust_credits(
  p_operation uuid,p_actor uuid,p_target uuid,p_amount integer,p_description text,p_plan text
) returns jsonb language plpgsql security invoker set search_path=pg_catalog,public as $$
declare
  prev public.nx_admin_credit_adjustments%rowtype;
  balance integer;
  ref text := 'admin_' || p_operation::text;
begin
  if p_operation is null or p_actor is null or p_target is null or p_amount is null or
     p_amount=0 or p_amount not between -100000 and 100000 or
     p_description is null or char_length(btrim(p_description)) not between 1 and 240 or
     char_length(p_description)>240 or
     (p_plan is not null and char_length(p_plan) not between 1 and 80) then
    raise exception using errcode='22023',message='Ajuste inválido';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(ref,0));
  select * into prev from public.nx_admin_credit_adjustments where operation_id=p_operation;
  if found then
    if prev.actor_id is distinct from p_actor or prev.target_id is distinct from p_target or
       prev.amount is distinct from p_amount or prev.description is distinct from p_description or
       prev.plan_name is distinct from p_plan then
      raise exception using errcode='22023',message='Operação divergente';
    end if;
    return jsonb_build_object('ok',true,'operationId',p_operation,'newBalance',prev.balance_after,'alreadyApplied',true);
  end if;
  if exists(select 1 from public.credit_ledger where reference_id=ref) then
    raise exception using errcode='22023',message='Histórico divergente';
  end if;
  -- UPDATE locks the target row; negative balance is rejected, never silently clamped.
  update public.profiles
    set credits=coalesce(credits,0)+p_amount,plan_name=coalesce(p_plan,plan_name)
    where id=p_target and coalesce(credits,0)::bigint+p_amount between 0 and 2147483647
    returning credits into balance;
  if not found then raise exception using errcode='22023',message='Perfil ou saldo inválido'; end if;
  insert into public.credit_ledger(user_id,delta,balance_after,task,description,reference_id)
    values(p_target,p_amount,balance,'admin_adjust',p_description,ref);
  insert into public.nx_admin_credit_adjustments(operation_id,actor_id,target_id,amount,description,plan_name,balance_after)
    values(p_operation,p_actor,p_target,p_amount,p_description,p_plan,balance);
  return jsonb_build_object('ok',true,'operationId',p_operation,'newBalance',balance,'alreadyApplied',false);
end;
$$;
revoke all on function public.nx_admin_adjust_credits(uuid,uuid,uuid,integer,text,text) from public,anon,authenticated;
grant execute on function public.nx_admin_adjust_credits(uuid,uuid,uuid,integer,text,text) to service_role;
commit;
