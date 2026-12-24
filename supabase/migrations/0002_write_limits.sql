-- 0002_write_limits.sql
-- Limits on writing journal data. They live in the database, not only in
-- the app, because any signed-in user can call Supabase's API directly with
-- their own session and skip our server action. RLS already keeps people
-- out of each other's rows; these keep anyone from filling the database.
--
--   1. Entries can only be dated from the day you joined to today.
--   2. At most 20 sections per day.
--   3. At most 120 writes a minute per person (a save is 2 writes).
--   4. The settings module list has a size limit.

-- A schema the API doesn't expose: users can't read or reset their counters.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- 1. Entry dates ------------------------------------------------------------
-- From the day before the account was created (UTC) to tomorrow (UTC). The
-- day of slack each way covers every time zone; the app applies the exact
-- day in the person's own time zone on top of this.
create function private.check_entry_date()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  joined date;
  today  date := (now() at time zone 'utc')::date;
begin
  select (u.created_at at time zone 'utc')::date into joined
  from auth.users u
  where u.id = new.user_id;

  if joined is null
     or new.entry_date < joined - 1
     or new.entry_date > today + 1 then
    raise exception 'Entries can only be dated from the day you joined to today.'
      using errcode = '23514'; -- check_violation
  end if;
  return new;
end;
$$;

create trigger entries_check_date
  before insert or update of entry_date on public.entries
  for each row execute function private.check_entry_date();

-- 2. Sections per day -------------------------------------------------------
-- The app has 6 sections; 20 leaves room for new modules. Without a cap,
-- someone could add thousands of made-up section types to one day.
create function private.limit_blocks_per_entry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.entry_blocks b
      where b.entry_id = new.entry_id) >= 20 then
    raise exception 'Too many sections on one day.'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger entry_blocks_limit_per_entry
  before insert on public.entry_blocks
  for each row execute function private.limit_blocks_per_entry();

-- 3. Rate limit -------------------------------------------------------------
-- One row per person: the current minute and how many writes they've made
-- in it. A fixed one-minute window: simple, and fine at this size.
create table private.write_counts (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  window_start timestamptz not null,
  writes       integer not null
);
-- A second lock in case the schema is ever exposed: with RLS on and no
-- policies, users can't touch it. The trigger below still can, because it
-- runs as the table's owner.
alter table private.write_counts enable row level security;

create function private.limit_write_rate()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  used integer;
begin
  insert into private.write_counts as c (user_id, window_start, writes)
  values (new.user_id, date_trunc('minute', now()), 1)
  on conflict (user_id) do update
    set writes = case when c.window_start = excluded.window_start
                      then c.writes + 1 else 1 end,
        window_start = excluded.window_start
  returning c.writes into used;

  if used > 120 then
    -- KL429: our own code (like HTTP 429), so the app can recognise it.
    raise exception 'Too many saves. Wait a minute and try again.'
      using errcode = 'KL429';
  end if;
  return new;
end;
$$;

create trigger entries_limit_rate
  before insert or update on public.entries
  for each row execute function private.limit_write_rate();

create trigger entry_blocks_limit_rate
  before insert or update on public.entry_blocks
  for each row execute function private.limit_write_rate();

-- 4. Settings size ----------------------------------------------------------
-- The module list is written by the user too, so give it a ceiling.
alter table public.user_settings
  add constraint user_settings_modules_limit
  check (cardinality(modules) <= 32
         and octet_length(array_to_string(modules, ',')) <= 1024);
