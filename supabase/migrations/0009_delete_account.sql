-- 0009_delete_account.sql
-- "Delete my account": removes the signed-in person's account and, through
-- on delete cascade, everything of theirs: entries and their sections,
-- moods, settings, profile, connections (both directions) and the private
-- counters. Nothing is kept.
--
-- A database function instead of the service-role key: the key never has
-- to live in the app, and this can only ever delete the caller's own
-- account. Only adds a function.

begin;

create function public.delete_my_account(confirm text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then
    raise exception 'Not signed in.' using errcode = '42501';
  end if;
  -- The app sends what you typed. A stray call can't delete by accident.
  if confirm is distinct from 'delete' then
    raise exception 'Type delete to confirm.' using errcode = '22023';
  end if;
  delete from auth.users where id = me;
end;
$$;

revoke execute on function public.delete_my_account(text) from public, anon;
grant execute on function public.delete_my_account(text) to authenticated;

commit;
