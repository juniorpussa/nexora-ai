-- Somente HOMOLOGAÇÃO primeiro. Preserve ledger e backups; não aplicar em produção sem validar o schema real e reconciliar sessões antigas.
begin;
create table if not exists public.nx_stripe_purchases (
  session_id text primary key,
  user_id uuid not null,
  plan_id text not null,
  credits integer not null check (credits > 0),
  amount_cents integer not null check (amount_cents > 0),
  currency text not null check (currency = 'brl'),
  created_at timestamptz not null default now()
);
alter table public.nx_stripe_purchases enable row level security;
alter table public.nx_stripe_purchases force row level security;
revoke all on public.nx_stripe_purchases from public, anon, authenticated;
grant select, insert on public.nx_stripe_purchases to service_role;

create or replace function public.nx_apply_stripe_purchase(p_session text,p_user uuid,p_plan text,p_cents integer,p_currency text)
returns jsonb language plpgsql security invoker set search_path=pg_catalog,public as $$
declare
  n integer; expected integer; label text; balance integer;
  existing public.nx_stripe_purchases%rowtype;
  ref text := 'stripe_' || p_session;
begin
  case p_plan
    when 'inicial_60' then n:=60; expected:=4000; label:='Pacote Inicial';
    when 'criador_180' then n:=180; expected:=9700; label:='Plano Criador Pro';
    when 'escala_450' then n:=450; expected:=19700; label:='Plano Escala';
    else raise exception 'Plano inválido';
  end case;
  if p_session is null or p_session !~ '^cs_(test|live)_[A-Za-z0-9_]{1,200}$' or p_user is null or p_cents is distinct from expected or p_currency is distinct from 'brl' then
    raise exception 'Sessão inválida';
  end if;
  -- Serializa retries da mesma sessão. A PK também impede duplicidade.
  perform pg_advisory_xact_lock(hashtextextended(p_session,0));
  select * into existing from public.nx_stripe_purchases where session_id=p_session;
  if found then
    if existing.user_id<>p_user or existing.plan_id<>p_plan or existing.amount_cents<>p_cents then raise exception 'Sessão divergente'; end if;
    return jsonb_build_object('ok',true,'alreadyCredited',true);
  end if;
  -- Nunca creditar de novo uma sessão anteriormente registrada. Casos ambíguos exigem conciliação.
  if exists (select 1 from public.credit_ledger where reference_id=ref) then
    if not exists (select 1 from public.credit_ledger where reference_id=ref and user_id=p_user and delta=n) then raise exception 'Histórico divergente'; end if;
    return jsonb_build_object('ok',true,'alreadyCredited',true);
  end if;
  update public.profiles set credits=coalesce(credits,0)+n,plan_name=label where id=p_user returning credits into balance;
  if not found then raise exception 'Perfil inexistente'; end if;
  insert into public.credit_ledger(user_id,delta,balance_after,task,description,reference_id)
    values(p_user,n,balance,'stripe_purchase','Compra Stripe ('||label||')',ref);
  insert into public.nx_stripe_purchases(session_id,user_id,plan_id,credits,amount_cents,currency)
    values(p_session,p_user,p_plan,n,p_cents,p_currency);
  return jsonb_build_object('ok',true,'alreadyCredited',false);
end;
$$;
revoke all on function public.nx_apply_stripe_purchase(text,uuid,text,integer,text) from public,anon,authenticated;
grant execute on function public.nx_apply_stripe_purchase(text,uuid,text,integer,text) to service_role;
-- Pré-flight de checkout: verifica acesso às tabelas e colunas reais com a service role.
create or replace function public.nx_stripe_checkout_ready()
returns boolean language plpgsql security invoker set search_path=pg_catalog,public as $$
begin
  perform id,credits,plan_name from public.profiles where false;
  perform user_id,delta,balance_after,task,description,reference_id from public.credit_ledger where false;
  perform session_id from public.nx_stripe_purchases where false;
  return has_table_privilege(current_user,'public.profiles','UPDATE') and
    has_table_privilege(current_user,'public.credit_ledger','INSERT') and
    has_table_privilege(current_user,'public.nx_stripe_purchases','INSERT') and
    has_function_privilege(current_user,'public.nx_apply_stripe_purchase(text,uuid,text,integer,text)','EXECUTE');
end; $$;
revoke all on function public.nx_stripe_checkout_ready() from public,anon,authenticated;
grant execute on function public.nx_stripe_checkout_ready() to service_role;
commit;
