-- 0005_profiles.sql
-- Usernames and display names, for adding friends (Phase 6).
--
-- For now you can only see your own profile. Migration 0006 (friends) lets
-- friends see each other's, and adds the one way to reach someone else's:
-- sending a friend request to an exact username. There is no way to list
-- or search profiles.

begin;

create table public.profiles (
  user_id       uuid primary key default auth.uid()
                references auth.users (id) on delete cascade,
  -- Lowercase only, so "Sam" and "sam" can't both exist: the unique rule
  -- below is case-insensitive in practice. Must match USERNAME_PATTERN and
  -- RESERVED_USERNAMES in src/features/profiles/username.ts (a test checks).
  username      text not null
                constraint profiles_username_format
                check (username ~ '^[a-z0-9_]{3,20}$')
                constraint profiles_username_reserved
                check (username not in ('admin', 'administrator', 'api',
                  'friends', 'help', 'kaizen', 'kaizenlogs', 'login',
                  'mod', 'moderator', 'null', 'official', 'privacy', 'root',
                  'settings', 'signup', 'staff', 'support', 'system', 'team',
                  'today', 'undefined')),
  -- What friends see ("Sam feels calm"). Trimmed, 1–40 characters, and no
  -- control characters such as new lines.
  display_name  text not null
                constraint profiles_display_name_format
                check (display_name = btrim(display_name)
                       and char_length(display_name) between 1 and 40
                       and display_name !~ '[[:cntrl:]]'),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),

  constraint profiles_username_unique unique (username)
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Same per-person rate limit as journal writes (migration 0002).
create trigger profiles_limit_rate
  before insert or update on public.profiles
  for each row execute function private.limit_write_rate();

-- Row Level Security: only your own profile, for now. No delete policy: a
-- profile goes away with the account (on delete cascade).
alter table public.profiles enable row level security;

create policy "Own profile: read" on public.profiles
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Own profile: create" on public.profiles
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Own profile: change" on public.profiles
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

grant select, insert, update on public.profiles to authenticated;

commit;
