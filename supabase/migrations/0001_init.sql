-- 0001_init.sql: journal tables and their security rules.
--
-- entries         one row per user per day
-- entry_blocks    one row per section (module) written that day
-- user_settings   which modules a user uses, in order, and their time zone
--
-- Every table has Row Level Security (RLS): a signed-in user can only reach
-- their own rows. Deleting a user from auth.users deletes all of their data.
--
-- Run once per Supabase project, in the SQL editor. All or nothing.

begin;

-- ---------------------------------------------------------------------------
-- Shared: keep updated_at current on every UPDATE.
-- ---------------------------------------------------------------------------
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- entries: one per user per day.
-- ---------------------------------------------------------------------------
create table public.entries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid()
              references auth.users (id) on delete cascade,
  -- The day as the user lived it. A plain date, never converted between
  -- time zones.
  entry_date  date not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  -- One entry per user per day. Also the index for "my entries, by date".
  constraint entries_one_per_day unique (user_id, entry_date),
  -- Lets entry_blocks check that a block's owner matches its entry's owner.
  constraint entries_id_user_id unique (id, user_id)
);

create trigger entries_set_updated_at
  before update on public.entries
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- entry_blocks: one per module used on a day (grateful, priority, ...).
-- ---------------------------------------------------------------------------
create table public.entry_blocks (
  id          uuid primary key default gen_random_uuid(),
  entry_id    uuid not null,
  -- Copied from the entry so RLS can check ownership without a lookup.
  user_id     uuid not null default auth.uid(),
  -- Module key from the app's registry. Lowercase letters and underscores.
  type        text not null
              constraint entry_blocks_type_format
              check (type ~ '^[a-z][a-z_]{0,31}$'),
  -- The section's content. Becomes ciphertext + iv in Phase 5.
  data        jsonb not null
              constraint entry_blocks_data_size
              check (octet_length(data::text) <= 20000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  -- At most one block of each type per day.
  constraint entry_blocks_one_per_type unique (entry_id, type),
  -- The block's (entry, owner) pair must exist in entries, so a block can't
  -- point at someone else's entry. Deleting the entry deletes its blocks.
  constraint entry_blocks_entry_owner
    foreign key (entry_id, user_id)
    references public.entries (id, user_id)
    on delete cascade
);

-- RLS filters on user_id.
create index entry_blocks_user_id_idx on public.entry_blocks (user_id);

create trigger entry_blocks_set_updated_at
  before update on public.entry_blocks
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- user_settings: one row per user, created by the app on first sign-in.
-- ---------------------------------------------------------------------------
create table public.user_settings (
  user_id     uuid primary key default auth.uid()
              references auth.users (id) on delete cascade,
  -- Enabled modules, in page order. Default = the full template.
  modules     text[] not null
              default array['priority', 'grateful', 'affirmation',
                            'highlights', 'learned', 'lesson'],
  -- IANA name such as 'America/Los_Angeles'. The app checks it's real.
  time_zone   text not null default 'UTC'
              constraint user_settings_time_zone_format
              check (time_zone ~ '^[A-Za-z0-9_+/-]{1,64}$'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger user_settings_set_updated_at
  before update on public.user_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security: each signed-in user sees and changes only their rows.
-- (select auth.uid()) is evaluated once per query instead of once per row.
-- ---------------------------------------------------------------------------
alter table public.entries       enable row level security;
alter table public.entry_blocks  enable row level security;
alter table public.user_settings enable row level security;

create policy "Own entries: read" on public.entries
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Own entries: create" on public.entries
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Own entries: change" on public.entries
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "Own entries: delete" on public.entries
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "Own blocks: read" on public.entry_blocks
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Own blocks: create" on public.entry_blocks
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Own blocks: change" on public.entry_blocks
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "Own blocks: delete" on public.entry_blocks
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "Own settings: read" on public.user_settings
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Own settings: create" on public.user_settings
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Own settings: change" on public.user_settings
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
-- No delete policy: settings go away when the account is deleted.

-- ---------------------------------------------------------------------------
-- API access. This project doesn't expose new tables automatically, so open
-- them to signed-in users only. Signed-out visitors (anon) get nothing.
-- RLS above still decides which rows.
-- ---------------------------------------------------------------------------
grant select, insert, update, delete on public.entries      to authenticated;
grant select, insert, update, delete on public.entry_blocks to authenticated;
grant select, insert, update         on public.user_settings to authenticated;

commit;
