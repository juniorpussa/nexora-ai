-- Reversível. Preserva dados da homologação e não toca na 134.
begin;
alter table public.nx14_operation rename to nx14_operation_suspended;
alter table public.nx14_history rename to nx14_history_suspended;
alter table public.nx14_project rename to nx14_project_suspended;
commit;
