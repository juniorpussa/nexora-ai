-- NEXORA: segurança aplicada em produção e cancelamento preservando histórico.
begin;
revoke insert, update, delete, truncate on table public.scheduled_posts from public, anon, authenticated;
drop policy if exists scheduled_posts_owner_delete on public.scheduled_posts;
do $$
declare regra_atual text;
begin
  select pg_get_expr(conbin, conrelid) into strict regra_atual from pg_constraint
  where conrelid = 'public.scheduled_posts'::regclass and conname = 'scheduled_posts_status_check';
  if regra_atual not like '%''cancelled''%' then
    execute format('alter table public.scheduled_posts drop constraint scheduled_posts_status_check, add constraint scheduled_posts_status_check check ((%s) or status = %L)', regra_atual, 'cancelled');
  end if;
end $$;
commit;
