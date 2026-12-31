-- 0006_username_changes.sql
-- Your username is how friends find you, so it can change at most once
-- every 30 days. The first change has no wait, so a typo made when
-- signing up can be fixed straight away. Your name can change any time.
--
-- Only adds things: a column and a trigger. Existing rows get null, which
-- means "never changed".

begin;

alter table public.profiles
  add column username_changed_at timestamptz;

create function private.limit_username_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    -- Set only by this trigger, never by hand.
    new.username_changed_at := null;
  elsif new.username is distinct from old.username then
    if old.username_changed_at > now() - interval '30 days' then
      -- KL430: our own code, so the app can say when you can change it.
      raise exception 'You can change your username once every 30 days.'
        using errcode = 'KL430';
    end if;
    new.username_changed_at := now();
  else
    new.username_changed_at := old.username_changed_at;
  end if;
  return new;
end;
$$;

create trigger profiles_limit_username_changes
  before insert or update on public.profiles
  for each row execute function private.limit_username_changes();

commit;
