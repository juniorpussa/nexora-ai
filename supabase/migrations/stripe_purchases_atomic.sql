-- NEXORA.AI — run only after confirming profiles and credit_ledger schema in staging.
-- Additive migration. No historical balances are changed.
begin;
create table if not exists public.nx_stripe_receipts (
  session_id text primary key check (session_id ~ '^cs_(test|live)_[A-Za-z0-9]+$'),
  user_id uuid not null,
  plan_id text not null check (plan_id in ('inicial_60','criador_180','escala_450')),
  amount_cents integer not null check (amount_cents > 0),
  currency text not null check (currency in ('brl','usd','eur')),
  credited_at timestamptz not null default now()
);
alter table public.nx_stripe_receipts enable row level security;
revoke all on public.nx_stripe_receipts from public, anon, authenticated;
grant select, insert on public.nx_stripe_receipts to service_role;

-- The unique receipt and the profile/ledger writes share a single transaction.
-- The receipt's PK serializes duplicate deliveries, including concurrent ones.
create or replace function public.nx_apply_stripe_purchase(
  p_user_id uuid, p_session_id text, p_plan_id text,
  p_amount_cents integer, p_currency text
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_credits integer;
  v_name text;
  v_balance integer;
  v_rows integer;
  v_receipt public.nx_stripe_receipts%rowtype;
  v_ref text := 'stripe_' || p_session_id;
begin
  case p_plan_id
    when 'inicial_60' then v_credits := 60; v_name := 'Pacote Inicial';
    when 'criador_180' then v_credits := 180; v_name := 'Plano Criador Pro';
    when 'escala_450' then v_credits := 450; v_name := 'Plano Escala';
    else raise exception 'invalid plan';
  end case;
  if p_user_id is null or p_session_id is null or p_amount_cents is null or p_amount_cents <= 0
     or p_currency is null or p_currency not in ('brl','usd','eur') then
    raise exception 'invalid purchase';
  end if;
  insert into public.nx_stripe_receipts(session_id,user_id,plan_id,amount_cents,currency)
  values (p_session_id,p_user_id,p_plan_id,p_amount_cents,p_currency)
  on conflict (session_id) do nothing;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    select * into strict v_receipt from public.nx_stripe_receipts where session_id=p_session_id;
    if v_receipt.user_id <> p_user_id or v_receipt.plan_id <> p_plan_id
       or v_receipt.amount_cents <> p_amount_cents or v_receipt.currency <> p_currency then
      raise exception 'receipt conflict';
    end if;
    return jsonb_build_object('ok',true,'alreadyCredited',true);
  end if;
  -- Preserve historical payments already recorded by the previous webhook.
  if exists(select 1 from public.credit_ledger where reference_id=v_ref) then
    if not exists(select 1 from public.credit_ledger where reference_id=v_ref and user_id=p_user_id) then
      raise exception 'historical receipt conflict';
    end if;
    return jsonb_build_object('ok',true,'alreadyCredited',true);
  end if;
  update public.profiles
     set credits=coalesce(credits,0)+v_credits,
         plan_name=case when is_admin then plan_name else v_name end
   where id=p_user_id
   returning credits into v_balance;
  if not found then raise exception 'profile missing'; end if;
  insert into public.credit_ledger(user_id,delta,balance_after,task,description,reference_id)
  values (p_user_id,v_credits,v_balance,'stripe_purchase','Compra Stripe (' || v_name || ')',v_ref);
  return jsonb_build_object('ok',true,'credited',true,'creditsAdded',v_credits,'newBalance',v_balance);
end;
$$;
revoke all on function public.nx_apply_stripe_purchase(uuid,text,text,integer,text) from public, anon, authenticated;
grant execute on function public.nx_apply_stripe_purchase(uuid,text,text,integer,text) to service_role;

create or replace function public.nx_stripe_checkout_ready()
returns boolean language sql stable security invoker set search_path = '' as $$
  select to_regclass('public.nx_stripe_receipts') is not null
     and to_regprocedure('public.nx_apply_stripe_purchase(uuid,text,text,integer,text)') is not null
     and (select count(*)=4 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name in ('id','credits','plan_name','is_admin'))
     and (select count(*)=6 from information_schema.columns where table_schema='public' and table_name='credit_ledger' and column_name in ('user_id','delta','balance_after','task','description','reference_id'));
$$;
revoke all on function public.nx_stripe_checkout_ready() from public, anon, authenticated;
grant execute on function public.nx_stripe_checkout_ready() to service_role;
commit;
