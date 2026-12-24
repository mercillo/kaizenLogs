-- 0003_moods.sql
-- "How are you feeling?": one mood per person per day, from a fixed list.
-- Private for now; Phase 6 adds a read policy so accepted connections can
-- see a mood you chose to share. The mood is a fixed word, never free text,
-- so nothing you write in your journal can leak through it.

begin;

create table public.daily_moods (
  user_id     uuid not null default auth.uid()
              references auth.users (id) on delete cascade,
  -- The day as you lived it, like entries.entry_date.
  mood_date   date not null,
  -- Must match MOODS in src/features/moods/moods.ts (a test checks).
  mood        text not null
              constraint daily_moods_mood_check
              check (mood in ('happy', 'calm', 'grateful', 'tired',
                              'stressed', 'anxious', 'sad', 'angry')),
  -- Whether connections may see it. Nothing reads this until Phase 6.
  shared      boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  -- One per person per day; also what saving upserts on.
  primary key (user_id, mood_date)
);

create trigger daily_moods_set_updated_at
  before update on public.daily_moods
  for each row execute function public.set_updated_at();

-- Same write limits as journal entries (migration 0002). The date check now
-- takes the column to check as an argument, so both tables share it; the
-- existing entries trigger passes none and keeps checking entry_date.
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
begin
  select (u.created_at at time zone 'utc')::date into joined
  from auth.users u
  where u.id = new.user_id;

  if joined is null
     or checked < joined - 1
     or checked > today + 1 then
    raise exception 'Entries can only be dated from the day you joined to today.'
      using errcode = '23514'; -- check_violation
  end if;
  return new;
end;
$$;

create trigger daily_moods_check_date
  before insert or update of mood_date on public.daily_moods
  for each row execute function private.check_entry_date('mood_date');

create trigger daily_moods_limit_rate
  before insert or update on public.daily_moods
  for each row execute function private.limit_write_rate();

-- Row Level Security: only your own moods, for now.
alter table public.daily_moods enable row level security;

create policy "Own moods: read" on public.daily_moods
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Own moods: create" on public.daily_moods
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Own moods: change" on public.daily_moods
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "Own moods: delete" on public.daily_moods
  for delete to authenticated using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.daily_moods to authenticated;

commit;
