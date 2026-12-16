-- Aplicar depois da 134. Sem alteração ou exclusão de dados legados.
create table if not exists public.nx14_project (
 id uuid primary key, owner_id uuid not null, revision integer not null default 1,
 state jsonb not null, updated_at timestamptz not null default now(),
 unique(owner_id,id)
);
create index if not exists nx14_resume on public.nx14_project(owner_id,updated_at desc);
create table if not exists public.nx14_operation (
 owner_id uuid not null, project_id uuid not null, fingerprint text not null,
 kind text not null, status text not null check(status in ('pending','done','uncertain')),
 reserved numeric(12,6) not null check(reserved>=0), actual numeric(12,6) check(actual>=0),
 result jsonb, created_at timestamptz not null default now(),
 primary key(owner_id,project_id,fingerprint),
 foreign key(owner_id,project_id) references public.nx14_project(owner_id,id)
);
create table if not exists public.nx14_history (
 owner_id uuid not null, project_id uuid not null, revision integer not null,
 snapshot jsonb not null, created_at timestamptz not null default now(),
 primary key(owner_id,project_id,revision),
 foreign key(owner_id,project_id) references public.nx14_project(owner_id,id)
);
alter table public.nx14_project enable row level security;
alter table public.nx14_operation enable row level security;
alter table public.nx14_history enable row level security;
revoke all on public.nx14_project,public.nx14_operation,public.nx14_history from public,anon,authenticated;
grant select,insert,update on public.nx14_project,public.nx14_operation to service_role;
grant select,insert on public.nx14_history to service_role;
alter table public.nx14_operation add column if not exists provider_ref text;
alter table public.nx14_operation add column if not exists receipt text;
create unique index if not exists nx14_receipt on public.nx14_operation(receipt) where receipt is not null;
