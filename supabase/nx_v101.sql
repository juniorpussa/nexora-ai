begin;
create table if not exists public.nx_submissions(
 user_id uuid references auth.users on delete cascade,
 run text, step text, salt int, result jsonb, created_at timestamptz default now(),
 primary key(user_id,run,step,salt)
);
alter table public.nx_submissions enable row level security;
revoke all on public.nx_submissions from anon,authenticated,public;
grant select,insert,update,delete on public.nx_submissions to service_role;
insert into storage.buckets(id,name,public,file_size_limit)
 values ('nx-private','nx-private',false,52428800) on conflict(id) do nothing;
create policy nx_private_read on storage.objects for select to authenticated
 using(bucket_id='nx-private' and (storage.foldername(name))[1]=auth.uid()::text);
create policy nx_private_insert on storage.objects for insert to authenticated
 with check(bucket_id='nx-private' and (storage.foldername(name))[1]=auth.uid()::text
 and (storage.foldername(name))[2] in ('products','input'));

create table public.nx_renders(
 id uuid primary key, user_id uuid not null default auth.uid() references auth.users on delete cascade,
 state text not null default 'queued' check(state in ('queued','running','done','failed')),
 created_at timestamptz not null default now(), lease_until timestamptz,
 attempts int not null default 0, elapsed_ms int, finished_at timestamptz
);
alter table public.nx_renders enable row level security;
revoke all on public.nx_renders from public,anon,authenticated;
grant select,insert(id) on public.nx_renders to authenticated;
grant all on public.nx_renders to service_role;
create policy nx_render_self on public.nx_renders for select to authenticated using(user_id=auth.uid());
create policy nx_render_submit on public.nx_renders for insert to authenticated with check(user_id=auth.uid());
create index nx_queue on public.nx_renders(created_at) where state in ('queued','running');
create function public.nx_claim_render() returns setof public.nx_renders language sql as $$
 update public.nx_renders set state='failed', finished_at=now()
 where state='running' and lease_until<now() and attempts>=3;
 update public.nx_renders set state='running', attempts=attempts+1, lease_until=now()+interval '15 minutes'
 where id=(select id from public.nx_renders where state='queued' or (state='running' and lease_until<now() and attempts<3)
 order by created_at limit 1 for update skip locked) returning *;
$$;
revoke execute on function public.nx_claim_render() from public,anon,authenticated;
grant execute on function public.nx_claim_render() to service_role;
commit;
