-- 0007_friends.sql
-- Friend requests and friends ("connections" in the database).
--
-- - Both people must accept: a request stays pending until the other person
--   accepts it.
-- - People are found by exact username only, through send_friend_request.
--   There is still no way to list or search profiles.
-- - Either person can delete the row at any time: that's decline (pending,
--   you received it), cancel (pending, you sent it) and remove (friends).
--   Nobody is told.
-- - Limits: 20 friend-request attempts a day (each attempt counts, even one
--   for a username that doesn't exist, so usernames can't be probed), and
--   at most 50 pending requests sent at once.
--
-- Only adds things: a table, a counter table, two functions and a new read
-- policy on profiles.

begin;

create table public.connections (
  id            uuid primary key default gen_random_uuid(),
  requester_id  uuid not null references auth.users (id) on delete cascade,
  addressee_id  uuid not null references auth.users (id) on delete cascade,
  status        text not null default 'pending'
                constraint connections_status_check
                check (status in ('pending', 'accepted')),
  created_at    timestamptz not null default now(),
  accepted_at   timestamptz,

  constraint connections_not_self check (requester_id <> addressee_id),
  constraint connections_accepted_at
    check ((status = 'accepted') = (accepted_at is not null))
);

-- One row per pair, whichever way round it was sent.
create unique index connections_one_per_pair on public.connections (
  least(requester_id, addressee_id), greatest(requester_id, addressee_id)
);
create index connections_requester on public.connections (requester_id);
create index connections_addressee on public.connections (addressee_id);

-- Row Level Security: you see only rows you're in, and either person can
-- delete one. Nobody can insert or update directly; that goes through the
-- two functions below, which check the rules.
alter table public.connections enable row level security;

create policy "Own connections: read" on public.connections
  for select to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id));
create policy "Own connections: delete" on public.connections
  for delete to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id));

grant select, delete on public.connections to authenticated;

-- How many friend-request attempts each person made today (UTC). Hidden
-- like private.write_counts: RLS on, no policies.
create table private.friend_request_counts (
  user_id  uuid primary key references auth.users (id) on delete cascade,
  day      date not null,
  attempts integer not null
);
alter table private.friend_request_counts enable row level security;

-- Send a friend request to an exact username. Returns one word:
--   sent            the request was created
--   accepted        they had already asked you, so now you're friends
--   already_sent    you already asked them
--   already_friends you're already friends
--   not_found       no one has that username
--   self            that's you
--   no_profile      pick your own username first
--   limit_day       20 attempts today already
--   limit_pending   50 requests already waiting
create function public.send_friend_request(target_username text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me        uuid := auth.uid();
  them      uuid;
  existing  public.connections;
  tries     integer;
begin
  if me is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles where user_id = me) then
    return 'no_profile';
  end if;

  -- Count the attempt before looking anything up.
  insert into private.friend_request_counts as c (user_id, day, attempts)
  values (me, (now() at time zone 'utc')::date, 1)
  on conflict (user_id) do update
    set attempts = case when c.day = excluded.day then c.attempts + 1 else 1 end,
        day = excluded.day
  returning c.attempts into tries;
  if tries > 20 then
    return 'limit_day';
  end if;

  select user_id into them
  from public.profiles
  where username = lower(btrim(target_username));
  if them is null then
    return 'not_found';
  end if;
  if them = me then
    return 'self';
  end if;

  select * into existing
  from public.connections c
  where least(c.requester_id, c.addressee_id) = least(me, them)
    and greatest(c.requester_id, c.addressee_id) = greatest(me, them);
  if found then
    if existing.status = 'accepted' then
      return 'already_friends';
    elsif existing.requester_id = me then
      return 'already_sent';
    end if;
    -- They asked you first: asking back accepts it.
    update public.connections
    set status = 'accepted', accepted_at = now()
    where id = existing.id;
    return 'accepted';
  end if;

  if (select count(*) from public.connections
      where requester_id = me and status = 'pending') >= 50 then
    return 'limit_pending';
  end if;

  insert into public.connections (requester_id, addressee_id)
  values (me, them);
  return 'sent';
exception
  when unique_violation then
    -- They sent one at the same moment.
    return 'already_sent';
end;
$$;

-- Accept a request sent to you. Returns false if there's no such pending
-- request addressed to you (only the addressee can accept).
create function public.accept_friend_request(request_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.connections
  set status = 'accepted', accepted_at = now()
  where id = request_id
    and addressee_id = (select auth.uid())
    and status = 'pending';
  return found;
end;
$$;

revoke execute on function public.send_friend_request(text)
  from public, anon;
revoke execute on function public.accept_friend_request(uuid)
  from public, anon;
grant execute on function public.send_friend_request(text) to authenticated;
grant execute on function public.accept_friend_request(uuid) to authenticated;

-- Profiles: besides your own, you can see the name and username of anyone
-- you have a request with (so you know who's asking) or are friends with.
create policy "Connected profiles: read" on public.profiles
  for select to authenticated
  using (
    exists (
      select 1 from public.connections c
      where (c.requester_id = (select auth.uid()) and c.addressee_id = profiles.user_id)
         or (c.addressee_id = (select auth.uid()) and c.requester_id = profiles.user_id)
    )
  );

commit;
