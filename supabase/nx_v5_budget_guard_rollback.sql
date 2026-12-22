-- First disable strict mode and stop strict generation traffic. Existing ledger untouched.
begin;
drop function if exists public.nx_v5_budget_reserve(uuid,text,text,integer,integer,integer);
drop function if exists public.nx_v5_budget_snapshot(uuid,text);
commit;
