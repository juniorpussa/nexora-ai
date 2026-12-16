-- Aplicação separada, somente após homologação. Nenhum acesso direto pelo navegador.
create table if not exists public.nx_commercial_134 (
 owner_id uuid primary key,
 revision uuid not null,
 workflow jsonb not null,
 copy_allowance integer not null default 0 check(copy_allowance between 0 and 2),
 voice_allowance integer not null default 0 check(voice_allowance between 0 and 1)
);
alter table public.nx_commercial_134 enable row level security;
revoke all on public.nx_commercial_134 from public, anon, authenticated;
grant select,insert,update,delete on public.nx_commercial_134 to service_role;
