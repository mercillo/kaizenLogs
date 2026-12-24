-- 0004_periods.sql
-- An entry can now be a month, a quarter or a year, not only a day. Goals
-- and reviews for a period are blocks on that period's entry, so they get
-- autosave, write limits, RLS and (Phase 5) encryption like any day.
--
-- A period's entry is dated its first day: 2027-01-01 for the year 2027 and
-- for Q1 2027 and for January 2027. `period` tells them apart.

begin;

-- 1. The period column. Every existing row is a day.
alter table public.entries
  add column period text not null default 'day'
  constraint entries_period_check
  check (period in ('day', 'month', 'quarter', 'year'));

-- 2. Months, quarters and years are dated their first day.
alter table public.entries
  add constraint entries_period_starts_on_first_day
  check (
    period = 'day'
    or (period = 'month' and extract(day from entry_date) = 1)
    or (period = 'quarter' and extract(day from entry_date) = 1
        and extract(month from entry_date) in (1, 4, 7, 10))
    or (period = 'year' and extract(day from entry_date) = 1
        and extract(month from entry_date) = 1)
  );

-- 3. One entry per person per period (was: per day). Same index use for
--    "my days, by date", with period first in the lookup.
alter table public.entries drop constraint entries_one_per_day;
alter table public.entries
  add constraint entries_one_per_period unique (user_id, period, entry_date);

-- 4. The date limit from 0002/0003 learns periods. Days: from the day you
--    joined to today (a day of slack each way for time zones), as before.
--    Months, quarters, years: from the one you joined in up to the *next*
--    one, so you can set next year's goals in December.
create or replace function private.check_entry_date()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  joined  date;
  today   date := (now() at time zone 'utc')::date;
  checked date := (to_jsonb(new) ->> coalesce(tg_argv[0], 'entry_date'))::date;
  -- daily_moods has no period column: it's always a day.
  period  text := coalesce(to_jsonb(new) ->> 'period', 'day');
  step    interval := case period when 'month'   then interval '1 month'
                                  when 'quarter' then interval '3 months'
                                  when 'year'    then interval '1 year'
                      end;
  earliest date;
  latest   date;
begin
  select (u.created_at at time zone 'utc')::date into joined
  from auth.users u
  where u.id = new.user_id;

  if period = 'day' then
    earliest := joined - 1;
    latest   := today + 1;
  else
    earliest := date_trunc(period, joined - 1)::date;
    latest   := (date_trunc(period, today + 1) + step)::date;
  end if;

  if joined is null or checked < earliest or checked > latest then
    raise exception 'Entries can only be dated from the day you joined to today.'
      using errcode = '23514'; -- check_violation
  end if;
  return new;
end;
$$;

-- Changing an entry's period must be checked too, not only its date.
drop trigger entries_check_date on public.entries;
create trigger entries_check_date
  before insert or update of entry_date, period on public.entries
  for each row execute function private.check_entry_date();

commit;
