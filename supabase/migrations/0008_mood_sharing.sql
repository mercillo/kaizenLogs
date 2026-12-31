-- 0008_mood_sharing.sql
-- What friends can see of each other: moods you choose to share, and your
-- current streak (on by default, as accountability; off in Settings).
-- Never journal content: entries and entry_blocks stay yours only.
--
-- Only adds things: two settings columns, a read policy and a function.

begin;

alter table public.user_settings
  -- After picking a mood: ask "Share with friends?" each time, or always
  -- share. Either way you can unshare a single day.
  add column mood_sharing text not null default 'ask'
    constraint user_settings_mood_sharing_check
    check (mood_sharing in ('ask', 'always')),
  -- Whether friends see your streak number.
  add column share_streak boolean not null default true;

-- Friends can read a mood you shared, and only while you're friends.
create policy "Friends' shared moods: read" on public.daily_moods
  for select to authenticated
  using (
    shared
    and exists (
      select 1 from public.connections c
      where c.status = 'accepted'
        and ((c.requester_id = (select auth.uid()) and c.addressee_id = daily_moods.user_id)
          or (c.addressee_id = (select auth.uid()) and c.requester_id = daily_moods.user_id))
    )
  );

-- Your friends' current streaks: only friends who share theirs, only the
-- number, only 2 days or more. Same rule as the History page: a day counts
-- if it has any section or a mood; if today has nothing yet, yesterday's
-- streak is still alive. "Today" is in each friend's own time zone.
--
-- security definer so it can count a friend's days; it returns nothing
-- else about them.
create function public.friend_streaks()
returns table (user_id uuid, streak integer)
language sql
stable
security definer
set search_path = ''
as $$
  with friends as (
    select case when c.requester_id = (select auth.uid())
                then c.addressee_id else c.requester_id end as id
    from public.connections c
    where c.status = 'accepted'
      and (select auth.uid()) in (c.requester_id, c.addressee_id)
  ),
  sharing as (
    select f.id, (now() at time zone s.time_zone)::date as today
    from friends f
    join public.user_settings s on s.user_id = f.id
    where s.share_streak
  )
  select sh.id, run.streak
  from sharing sh
  cross join lateral (
    with days as (
      select e.entry_date as d
      from public.entries e
      where e.user_id = sh.id
        and e.period = 'day'
        and e.entry_date <= sh.today
        and exists (select 1 from public.entry_blocks b where b.entry_id = e.id)
      union
      select m.mood_date
      from public.daily_moods m
      where m.user_id = sh.id and m.mood_date <= sh.today
    ),
    start as (
      select case when exists (select 1 from days where d = sh.today)
                  then sh.today else sh.today - 1 end as s
    ),
    -- Newest first: the streak is the run where "days back from start"
    -- still equals the position in the list.
    ranked as (
      select start.s - days.d as back,
             row_number() over (order by days.d desc) - 1 as position
      from days, start
      where days.d <= start.s
    )
    select count(*)::integer as streak
    from ranked
    where back = position
  ) run
  where run.streak >= 2;
$$;

revoke execute on function public.friend_streaks() from public, anon;
grant execute on function public.friend_streaks() to authenticated;

commit;
