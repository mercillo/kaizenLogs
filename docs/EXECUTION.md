# KaizenLogs — Execution plan

How we build [PLAN.md](PLAN.md), step by step. **Each step is small enough to review in one sitting.** Each phase ends at a **checkpoint**, where we stop, test everything and commit before moving on.

Tick the boxes as you go.

---

## How every step works

1. **Build:** write the code for that step only.
2. **Review:** read the diff together before running anything that changes data (SQL, deletes).
3. **Test:** automated tests (`npm test`) for anything that's logic.
4. **Validate:** the manual checks listed under the step, in the browser or the Supabase dashboard.
5. **Pause:** don't start the next step until every box in this one is ticked.

### Pipeline (set up in Phase 0)

```
branch per phase (e.g. phase-1-login) → commit after each step → push
  ├─ GitHub Actions: lint + test + build   (must pass)
  └─ Local: npm run dev                     (run the manual checks here)
→ open PR → review the diff → merge to main = checkpoint
  └─ Vercel: production deploy
```

### Checkpoint routine (end of every phase)

- [ ] CI is green on the PR (lint, test, build)
- [ ] Every manual check in the phase is ticked, locally before merging, then a quick check of the live site after
- [ ] PR merged to `main`

If a check fails, fix it on the branch. Don't merge a broken phase.

### Free tiers only

No paid plans for now. That means:
- **Supabase free = 2 active projects per account.** KaizenLogs uses **one**, for local dev and the live site (PLAN decision 17). Free projects pause after ~1 week with no activity; unpause from the dashboard.
- **Vercel Hobby** is free for non-commercial use. Fine until KaizenLogs charges money.
- **Email:** a dedicated Gmail account as Supabase's SMTP sender from 6.0 (free, ~500 emails a day). Supabase's built-in sender only reaches your Supabase team, 2 emails an hour. Switch to a sender with your own domain (e.g. Resend) if the app grows past friends.
- Limits change, so check the billing pages if something stops working.

### Rules while building

- This is Next.js 16. Before writing code for a step, read the matching guide in `node_modules/next/dist/docs/` (see [AGENTS.md](../AGENTS.md)).
- The service-role (secret) key is used in **one** place only: deleting an account (7.1). Everything else runs as the signed-in user.
- Never log entry content.
- Style with Tailwind, **mobile-first**: unprefixed classes are the phone layout; `sm:` / `md:` / `lg:` add to it for bigger screens. Check every new page at phone width (~375px) first, then desktop.

---

## Phase 0 — Setup + pipeline

### 0.1 Free up a Supabase slot
- Do: in the Supabase dashboard, list your projects. Pause or delete the old KaizenLogs project (this rebuild replaces it). Pause any other project you don't use.
- Validate:
  - [ ] At most **1** other active project, so dev fits now and prod fits at Phase 7
  - [ ] If deleting the old project: export anything you want to keep first

### 0.2 Git + test script
- Build: `git init`, add a `"test": "vitest run"` script, first commit of the current state on `main`.
- Validate:
  - [ ] `npm test` runs the existing 17 tests and they pass
  - [ ] `git status` is clean after the commit
  - [ ] `.env*` is in `.gitignore`

### 0.3 Supabase dev project
- Build: create the **dev** Supabase project (free) and `.env.local` with the project URL and publishable (anon) key.
- Validate:
  - [ ] `npm run dev` starts and `/` loads
  - [ ] `git status` does **not** show `.env.local`

### 0.4 GitHub repo + CI
- Build: private GitHub repo, push `main`. Add `.github/workflows/ci.yml` that runs `npm ci`, `npm run lint`, `npm test`, `npm run build` on every push and PR.
- Validate:
  - [ ] The Actions tab shows a green run
  - [ ] Push a deliberately failing test on a branch → CI goes red → delete the branch

### 0.5 Vercel
- Build: import the repo into Vercel (Hobby). Set env vars pointing at the **dev** Supabase project for now. Only `main` deploys: *Settings → Build and Deployment → Ignored Build Step → Only build production*.
- Validate:
  - [ ] Pushing `main` produces a production deploy that loads
  - [ ] Pushing a branch does **not** deploy (it may show as Canceled)

### 0.6 Google sign-in + redirect config
- Build: Google Cloud OAuth client → Supabase *Auth → Providers → Google*. Supabase *URL configuration*: site URL `http://localhost:3000`; redirect allow-list for localhost and the Vercel production URL.
- Validate: tested in 1.1 (nothing to see yet).

**✅ Checkpoint 0:** the app runs locally, CI is green and Vercel deploys `main` only. From here on, each phase is a branch + PR.

---

## Phase 1 — Login

### 1.1 Google login + route protection
- Build: review the code copied from the old version (`src/proxy.ts`, `src/lib/supabase/*`, `src/features/auth/*`, `src/app/auth/callback`), then add `/login` and sign out.
- Test: `src/features/auth/next-path.test.ts` (blocks redirects to other sites).
- Validate:
  - [ ] Signed out, visiting `/today` sends you to `/login`
  - [ ] "Continue with Google" signs you in and lands on `/today`
  - [ ] Refreshing keeps you signed in
  - [ ] Sign out works, and `/today` is protected again
  - [ ] `/login?next=//evil.com` does **not** send you to another site after login

### 1.2 Email sign-up + confirmation
- Build: `/signup`, `/auth/confirm`, email + password on `/login`.
- Dashboard: *Authentication → Emails → Confirm signup*: link to `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`, so the link is verified by our server.
- Note: Supabase's built-in email allows only a few messages an hour. That's fine for dev.
- Validate:
  - [ ] Sign up → confirmation email arrives → link signs you in
  - [ ] Signing in before confirming shows a clear message
  - [ ] A wrong password says "Invalid email or password", without revealing whether the email exists
  - [x] Signing up and then using Google with the **same email**: note what Supabase does (links the accounts or creates two) and decide if that's OK
    - **Result (2026-12-21):** one user. Sign-up for an email that already has a Google account sends nothing and adds no password, and still says "check your email". **Decided:** keep it. To add a password to a Google account, use "Forgot password?" (1.3).

### 1.3 Forgot / reset password
- Build: `/forgot-password`, `/reset-password`. Saving a new password signs out other devices.
- Dashboard: *Authentication → Emails → Reset password*: link to `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`.
- Validate:
  - [ ] Reset email arrives, the link opens the reset page, and the new password works
  - [ ] The old password no longer works
  - [ ] A used reset link doesn't work a second time

**✅ Checkpoint 1:** you can sign in and out with Google and with email. Keep **two email test accounts** (call them A and B) for Phase 2. Commit.

---

## Phase 2 — Database

### 2.1 Write the migration (no running yet)
- Build: `supabase/migrations/0001_init.sql` containing:
  - `entries` with `unique (user_id, entry_date)`
  - `entry_blocks` with `user_id` (kept matching its entry by a foreign key on `(entry_id, user_id)`), plain `data jsonb` for now, and `unique (entry_id, type)`
  - `user_settings` (`modules`, `time_zone`)
  - `on delete cascade` from `auth.users` → `entries` → `entry_blocks`, and `auth.users` → `user_settings`
  - an `updated_at` trigger
  - RLS **enabled on every table**, with select/insert/update/delete policies that use `auth.uid()`
  - grants to `authenticated` only (this project doesn't expose new tables automatically)
- **Pause:** walk through the SQL line by line before running it.

### 2.2 Run it on dev
- Build: run the migration in the Supabase SQL editor (dev project only).
- Validate:
  - [x] All three tables appear in the Table Editor
  - [x] Each table shows "RLS enabled"

### 2.3 Prove RLS works
- Build: `scripts/rls-check.mts` (`npm run rls-check`). Test accounts A and B are created in the dashboard (*Add user*, auto-confirm). It signs in as A and as B with the publishable key and tries to cross the line.
- Validate (the script prints pass/fail for each):
  - [x] A can create and read their own entry and block
  - [x] B reading A's rows gets **nothing**
  - [x] B updating or deleting A's rows changes **nothing**
  - [x] B inserting a row with A's `user_id` is **rejected**
  - [x] A second entry for the same user and date is rejected by the unique constraint

**✅ Checkpoint 2:** the data model is live, and you've seen RLS block another user. Commit.

---

## Phase 3 — Day page (plain text, dev only)

### 3.1 Module registry
- Build: `src/features/entries/modules/registry.ts`, with the six default modules, their labels, shapes, Zod schemas and length limits. This replaces the draft `src/features/entries/schema.ts`.
- Test (`registry.test.ts`):
  - [x] Each module accepts valid data
  - [x] It rejects a 4th item, text over the length limit, wrong types and unknown module types
  - [x] Priority items require `done` to be a boolean

### 3.2 Dates + time zone
- Build: update `src/features/entries/dates.ts` to use the user's time zone instead of a fixed one: `todayIn(tz)` and `isEditableDate(date, tz)`. On first sign-in, save the browser's time zone to `user_settings`.
- Test (`dates.test.ts`):
  - [x] 11:30 pm in Los Angeles is still "today" there, even though it's tomorrow in UTC
  - [x] Daylight-saving days work
  - [x] `2026-02-30` and `not-a-date` are rejected
  - [x] Tomorrow is rejected, while today and past dates are accepted
- Validate:
  - [x] After a first sign-in, `user_settings.time_zone` shows your zone

### 3.3 Save one block (server action)
- Build: `saveBlock(date, type, data)`. It checks you're signed in, checks the date, runs Zod, upserts the entry and then upserts that one block.
- Test: unit tests for the checks (bad date, bad type, bad data → error, nothing saved).
- Validate:
  - [x] Saving the same block twice updates it; it doesn't create a duplicate (check the Table Editor)

### 3.4 `/day/[date]` + `/today`
- Build: the page renders the enabled modules in order and fills in saved blocks, with a Save button per section until 3.5 adds autosave. Previous/next day links. `/today` redirects to today's date. A header on signed-in pages with sign out.
- Validate:
  - [ ] `/today` lands on the right date for your time zone
  - [ ] All six sections show, in the order from `user_settings.modules`
  - [ ] `/day/<tomorrow>` and `/day/garbage` show a friendly "can't open this day" message

### 3.5 Autosave
- Build: each section is a card (`src/components/ui/card.tsx`) and saves ~0.8 seconds after typing stops, right away when you leave a field or tick a box, and when the tab is hidden or you move to another day. One save at a time per card. Each shows *Saving…*, *Saved ✓* or *Couldn't save · Retry* in its header. The timing logic lives in `src/features/entries/autosave/` with unit tests.
- Validate:
  - [ ] Type, wait for "Saved ✓", refresh: the text is still there
  - [ ] Checking off a priority saves
  - [ ] DevTools → Network → Offline, then type: you see "Couldn't save · retry". Go back online and retry: it saves
  - [ ] Type, then close the tab right away: the browser asks "Leave site?". Stay, wait for "Saved ✓", then close
  - [ ] Editing a day from last week works
  - [ ] Typing fast doesn't send a request on every keystroke (check the Network tab)

### 3.6 Write limits
- Build: `supabase/migrations/0002_write_limits.sql`. The database itself refuses: entries dated before the day you joined or after today (a day of slack each way for time zones), more than 20 sections on one day, more than 120 writes a minute per person, and an oversized settings module list. The app applies the same date range in your own time zone (`isEditableDate` with `startDate` from settings), hides "Previous day" on your first day, and turns the database's refusals into readable messages.
- Why in the database: anyone signed in can call Supabase's API directly with their own session and skip our server action, so limits only in the app protect nothing.
- **Pause:** walk through the SQL before running it.
- Test: `npm run limits-check` (dates, sections per day, rate limit, as account A calling the API directly). `rls-check` and `save-check` use today's date now.
- Validate:
  - [ ] `limits-check` fails before the migration and passes after it
  - [ ] `rls-check` and `save-check` still pass
  - [ ] `/day/<the day before you joined>` shows "Can't open this day"; on your first day there's no "Previous day" link

### 3.7 Reflection prompts
- Build: `src/features/entries/prompts/`: `prompts.ts`, 60 reflection prompts we write ourselves (40 put ideas from *Atomic Habits*, *The Courage to Be Disliked* and *Chop Wood Carry Water* into our own words, credited as "Idea from …"; 20 general), and `pick.ts`, which picks one by date, the same for everyone, going through the whole list before repeating. Add a `prompted` kind in `modules/kinds/` (data + editor + a `case` in `module-editor.tsx`), stored as `{ promptId, prompt, text }`. Each prompt has an `id` that is **never changed or reused**; the prompt text is saved too, so old answers keep their question even if the list changes. The `lesson` module becomes "Reflection" using this kind. A "Different prompt" button. Existing `{ text }` lesson blocks are read as `{ promptId: null, prompt: null, text }`.
- Test: the same date always gives the same prompt; neighbouring days differ; every prompt is non-empty and unique; a saved prompt still shows after the list changes.
- Validate:
  - [ ] The prompt shows above the box, and stays the same after a refresh
  - [ ] "Different prompt" changes it, and the new one is what's saved with your answer

### 3.8 Quote of the day
- Build: `src/features/entries/quotes/quotes.ts`: short quotes (two sentences at most, a handful per book) from *Atomic Habits*, *The Courage to Be Disliked*, *Be Water, My Friend*, *Striking Thoughts* and *Chop Wood Carry Water*, credited with author and book. Wording is copied only from the book, the author's or estate's own site, or two sources that agree word for word, noted in a comment. Picked by date with `pickForDate` (shared with prompts). Shown at the top of the day page. Nothing stored.
- Test: same date → same quote; every quote comes up before a repeat; every quote has text and an author; none is over two sentences.
- Validate:
  - [ ] The quote shows under the date, with author and book
  - [ ] Moving to another day changes it; refreshing doesn't
  - [ ] Optional: fill in `chapter` for quotes you can find in your own copies

### 3.9 How are you feeling?
- Build: `supabase/migrations/0003_moods.sql`: `daily_moods` (`user_id`, `mood_date`, `mood`, `shared` default false, timestamps), one per user per day, RLS so only you can read and write yours. The database only accepts moods from the list, and the write limits from 0002 apply. A mood picker under the quote (`src/features/moods/`) that saves on tap; tapping it again clears it. No sharing yet; that's Phase 6.
- **Pause:** walk through the SQL before running it.
- Test: the mood list is validated on the server, like modules.
- Validate:
  - [ ] Tapping a mood saves it; tapping another changes it; refresh keeps it
  - [ ] `npm run rls-check` (extended): B can't read or change A's mood

**✅ Checkpoint 3:** you can write a full day's journal and it survives refreshes. Use it for real for a day or two before moving on. Commit.

---

## Phase 4 — History

### 4.1 Calendar
- Build: `/history` (linked from the header) shows a month calendar. Days you wrote on are filled in, with your mood's emoji if you picked one; tapping a day opens `/day/[date]`. Previous/next month, nothing before the month you joined. Emptying a section deletes its block, so "written" means something is actually there (the marks come from which blocks exist, not their text, so they keep working after encryption).
- Validate:
  - [ ] A new account sees an empty month with a friendly note
  - [ ] Days with writing are marked; empty days aren't, including a day where everything was deleted again
  - [ ] Tapping a day opens it, editable
  - [ ] Account B's calendar doesn't show A's days

### 4.2 Looking back
- Build: a "Looking back" card on the day page showing what you wrote 1 week, 1 month, 3 months and 1 year earlier, when those days exist: your priorities with their ticks, and your highlights. Each links to that day. Read-only. Loads only those few dates.
- Test: the earlier dates are right across month ends and leap years (e.g. 1 month before 31 March).
- Validate:
  - [ ] With an entry from a week ago, the card shows it with the right ticks
  - [ ] With no earlier entries, the card doesn't show at all

### 4.3 Months, quarters and years (migration 0004)
- Build: `supabase/migrations/0004_periods.sql`: `entries.period` (`day` / `month` / `quarter` / `year`, default `day`), the unique rule becomes `(user_id, period, entry_date)`, and a check that a month, quarter or year entry is dated its first day (quarters start 1 Jan, 1 Apr, 1 Jul, 1 Oct). The date limit from 0002 learns periods: from the period you joined up to the *next* period, so goals can be set ahead (e.g. next year's in December). All day queries filter on `period = 'day'`.
- **Pause:** walk through the SQL before running it.
- Test: `rls-check` (B can't see A's goals) and `limits-check` (a year before you joined is refused; next year is allowed; the year after isn't; a month entry dated the 15th is refused).
- Validate:
  - [ ] All existing days still load and save
  - [ ] `rls-check`, `limits-check`, `save-check` pass

### 4.4 Goals page
- Build: a `goals` kind (`{ items: [{ id, text, status, due }] }`; status *not started* / *in progress* / *done* / *dropped*; `due` an optional date; ids from `crypto.randomUUID()`), and a `review` text block for each period. `/goals` shows this year, this quarter and this month as collapsible cards (up to 10, 5 and 5 goals), each with its goals, due dates ("due in 12 days", "overdue"; no date means the end of the period) and a "How did it go?" review box you can fill in any time. Previous/next to move between periods, from the period you joined up to the next one. A "Goals" link in the header.
- Test: goal ids survive rewording and reordering; statuses and due dates are validated; quarter maths (which quarter a date is in, first and last day); bad `?year=` / `?quarter=` / `?month=` values are refused.
- Validate:
  - [ ] Set three goals for 2027, two for Q1 and two for January, with one due date; refresh; change a status; reorder
  - [ ] In December, next year, quarter and month are open; the ones after aren't
  - [ ] Collapsing a card stays collapsed after a refresh

### 4.5 Goals on the day page + end-of-period review
- Build: a "Your goals" card on the day page, collapsed by default and remembering whether you opened it: this year's, quarter's and month's goals with status and due date, read-only, with an "Edit goals" link. In the last 3 days of a month, quarter or year and the first 3 days of the next, a review card on the day page, e.g. "January in review": that period's goals with their statuses to update, its "How did it go?" box, and a link to set the next period's goals. (Reviewing on `/goals` works any time too.)
- Test: which reviews show on which days (end of March shows month *and* quarter; 31 December shows month, quarter and year; 2 January still shows them; 10 January shows none).
- Validate:
  - [ ] Opening `/day/<last day of a month>` shows the month's review card; updating a status there shows on `/goals`
  - [ ] The goals card is collapsed by default and doesn't crowd the page

### 4.6 Stats + streaks
- Build: on `/history`, two numbers: **current streak** (days in a row up to today; if today isn't written yet, yesterday's streak is still alive) and **days written this month** out of the days you could have written (e.g. 12/24). A day counts when you wrote anything at all, even just a mood (PLAN decision 14), and the calendar fills those days in. No priorities count: people often don't tick them off.
- Test: streak maths: today not written yet keeps yesterday's streak alive; a gap resets it; it crosses months and years; the month you joined counts from your first day.
- Validate:
  - [ ] Picking only a mood today makes the streak 1 and fills today in on the calendar
  - [ ] The numbers match the calendar for a month you check by hand

**✅ Checkpoint 4:** the journal is complete. Commit.

---

## Phase 5 — Encryption (skipped for v1)

Not part of the MVP (PLAN decision 19): v1 is the journal. The plan is kept under **After v1 → Encrypt journal content**, for when other people's journals are stored or the app is advertised as encrypted.

---

## Phase 6 — Connections & mood

See *Connections & mood* in [PLAN.md](PLAN.md). Only mood is ever shared, never journal content.

### 6.0 Email sender (so friends can sign up)

> **Done January 1, 2027:** emails are sent through `kaizenlogs.app@gmail.com`, and the privacy page says Gmail delivers them.

- Why: Supabase's built-in email only reaches members of your Supabase team, 2 emails an hour, so friends' sign-up and password-reset emails fail (`email_address_not_authorized`).
- You (not Claude) set it up; the app password never goes in the chat or the repo:
  1. Gmail account for the app: `kaizenlogs.app@gmail.com` (created). Turn on 2-Step Verification, then create an **app password** at myaccount.google.com/apppasswords.
  2. Supabase → *Authentication → Emails → SMTP Settings*: enable custom SMTP. Host `smtp.gmail.com`, port `587`, username = the Gmail address, password = the app password, sender email = the same Gmail address, sender name `KaizenLogs`.
  3. Supabase → *Authentication → Rate Limits*: emails per hour to 30 or so.
- Validate:
  - [x] Sign up with an address that isn't on your Supabase team (e.g. a `+test` alias of your Gmail): the confirmation arrives from KaizenLogs, and its link signs you in
  - [x] Forgot password for that account: the reset email arrives and works
  - [ ] Delete that test user in *Authentication → Users*

### 6.1 Profiles + usernames
- Build: `supabase/migrations/0005_profiles.sql`: `profiles` with RLS (your own row only, for now), the username rules and reserved names as database checks, and the write rate limit. Pick a username and display name on the first visit to `/friends`. There's no lookup function: the only way to reach someone else's profile is sending them a friend request (6.2), so usernames can't be probed without hitting the request limits.
- **Pause:** walk through the SQL before running it.
- Test: username rules (lowercase, 3–20, `a–z 0–9 _`, reserved names like `admin` rejected).
- Validate:
  - [ ] Two accounts can't take the same username, in any letter case
  - [ ] With the publishable key, listing `profiles` returns only your own row
  - [ ] `npm run rls-check` passes (now includes profile checks)

### 6.1b Welcome screen + customize your day
- Build: `/welcome` after the first sign-in (no settings row yet; the app layout redirects there). Step 1: your name (filled from Google when available) and a suggested username, or "Skip for now". Step 2: "The default" (every section) or "Customize" (turn sections on or off and reorder them). Finishing saves your time zone and sections, which marks the welcome as done. `/settings/sections` ("Customize your day", linked from the bottom of the day page) uses the same editor.
- Test: the section list must have at least one section, each real and listed once; username suggestions from names and emails.
- Validate:
  - [ ] A brand-new account lands on `/welcome`, not `/today`
  - [ ] Skipping the username still finishes, and `/friends` asks for it later
  - [ ] Customize: only the chosen sections show on today, in that order
  - [ ] An account that's set up is sent from `/welcome` to `/today`
  - [ ] Turning a section off and on again brings back what you wrote

### 6.1c Settings + username rule
- Build: `0006_username_changes.sql`: `profiles.username_changed_at` and a trigger that allows a username change at most once every 30 days (the first change has no wait) and sets that column itself. `/settings`: Profile (name any time; username shown read-only with the next allowed date while locked), Your day (current sections, "Customize"), Account (email, sign out). In the header, Settings replaces Sign out. `/friends` no longer edits the profile.
- **Pause:** walk through the SQL before running it. Only adds a column and a trigger.
- Validate:
  - [ ] A second username change within 30 days is refused with a clear message, and Settings shows the date you can change it again
  - [ ] Changing your name works any time
  - [ ] `npm run rls-check` passes (nobody can set `username_changed_at` by hand)

### 6.2 Friend requests
- Build: `0007_friends.sql`: `connections` (one row per pair, can't friend yourself) with RLS: you see and can delete only rows you're in; nobody inserts or updates directly. `send_friend_request(username)` looks up the exact username and creates the request in one step, answering one word (`sent`, `accepted` if they'd already asked you, `already_sent`, `already_friends`, `not_found`, `self`, `no_profile`, `limit_day`, `limit_pending`). `accept_friend_request(id)` works only for the person asked. Limits: 20 attempts a day (every attempt counts, even for a username that doesn't exist, so usernames can't be probed) and 50 pending at once. Profiles become readable by anyone you have a request with or are friends with. `/friends`: requests to you (Accept / Decline), Add a friend, requests you sent (Cancel), your friends (Remove friend, asks first). Decline, cancel and remove all delete the row, silently. Blocking (PLAN decision 13): not in v1.
- **Pause:** walk through the SQL before running it. Only adds things.
- Validate:
  - [ ] A request shows up for the other person only
  - [ ] Only the addressee can accept; the requester can't accept their own request
  - [ ] You can't connect to yourself, or create a second row for the same pair
  - [ ] Removing a connection works from either side and isn't announced
  - [ ] `npm run rls-check` passes (now includes friend checks; A uses 5 of its 20 daily attempts per run)
  - [ ] The 21st attempt in a day is refused with a clear message (checked in 6.5 with account C)

### 6.3 Mood sharing + streak sharing
- Build: `0008_mood_sharing.sql`: a read policy on `daily_moods` for accepted friends when `shared` is true; `user_settings.mood_sharing` (`ask` / `always`, default `ask`) and `user_settings.share_streak` (default **on**: friends as accountability, PLAN decision 22); `friend_streaks()`, which returns only each friend's current streak number (2 days or more, their time zone, same rule as History: any section or a mood), and only for friends who share it. The mood picker gets the share choice: with *ask*, "Share with friends?" after you pick; with *always*, it shares and shows "Shared · Unshare". Settings: mood sharing and "Show my streak to friends". The welcome screen says your streak is shared and where to turn it off.
- **Pause:** walk through the SQL before running it. Only adds things.
- Validate:
  - [ ] Picking a mood twice on the same day updates it
  - [ ] *Ask every time* asks; *always share* doesn't; either way you can unshare one day
  - [ ] Turning off "Show my streak to friends" hides it from friends straight away

### 6.4 Friends feed
- Build: at the top of `/friends`, "How your friends are feeling": a newest-first feed of mood posts, one per friend per day (changing a mood updates its post and moves it up). Each post: emoji, "Sam feels happy" (today) or "Sam felt calm" (earlier), "Today · Dec 30" / "Yesterday · Dec 29" / "Sunday · Dec 28", and the friend's current 🔥 streak from 2 days up. The last 7 days first; "Show older" loads 7 more. Hard moods from today or yesterday add "Maybe check in on them?". With nothing shared yet: "No moods shared yet…". The friends list shows each friend's 🔥 streak too.
- Validate:
  - [x] Newest first; changing a mood moves that post to the top instead of adding one
  - [x] Unshared days never appear
  - [x] "Show older" loads the previous week
  - [x] Streaks show from 2 days, never for someone who turned sharing off
  - [x] Works at phone width

### 6.5 Prove it with RLS
- Build: extend `npm run rls-check` with a third test account, C.
- Validate (the script prints pass/fail for each):
  - [x] A and B connected: B sees A's **shared** mood, and **not** an unshared one
  - [x] C (a stranger) sees nothing of A: no profile, no mood, no connections, no streak
  - [x] A pending request shows no mood or streak in either direction
  - [x] After removing, B loses access straight away
  - [x] `friend_streaks()` returns only numbers, only for friends who share them
  - [x] Nobody can read anyone else's journal tables, connected or not
  - [x] The 21st friend-request attempt in a day is refused

**✅ Checkpoint 6:** you and a friend can connect and see each other's shared mood, and nothing else. Commit.

---

## Phase 7 — Settings, privacy, deploy

### 7.1 Settings + delete account
- Build: add to `/settings` (from 6.1c): time zone and delete account (type "delete" to confirm); mood sharing arrives in 6.3. Deleting runs on the server with the service-role key, the only place it's used.
- Validate:
  - [x] Changing the time zone changes what `/today` opens
  - [x] Deleting a test account leaves **zero rows** for it in every table, and in `auth.users`
  - [x] The deleted account can't sign in
  - [x] Other accounts are untouched

### 7.2 Polish
- Build: "page not found" and error pages; an app icon and web manifest so it can be added to the home screen and opens like an app; the landing page mentions friends and stops saying "private to you"; empty states (e.g. `/friends` with no friends yet); loading states; an accessibility pass (labels, focus, contrast, keyboard).
- Validate:
  - [x] A bad URL shows the app's own "page not found"
  - [ ] On your phone, "Add to Home Screen" gives the app icon, and it opens without the browser bar
  - [ ] Every page works at phone width, and with the keyboard only

### 7.2b Redesign: "Bold calm" (PLAN decision 23)
Three checkpoints; each page checked at 320px and 1280px, in light and dark.

**7.2b-1 Foundations**
- Build: colour tokens for light and dark (CSS variables; `data-theme` on `<html>` for an explicit choice, the device setting otherwise), Space Grotesk + Inter via `next/font`; the theme switch (Light / Dark; the device's setting until you pick) in the top bar and Settings, applied by an inline script before first paint; top bar on wide screens, bottom tab bar on phones (active tab highlighted, safe-area aware); shared card, button, input and chip styles.
- Validate:
  - [x] Reloading in Dark never flashes light, and vice versa; with nothing picked it follows the OS
  - [x] Tab bar on phones, top bar from tablet width up; the current page is highlighted
  - [x] Text passes 4.5:1 in both themes

**7.2b-2 Today**
- Build: weekday + big date, streak card with the week strip, quote card, emoji mood chips, sections as cards; on wide screens a side column with the streak, this month's goals and a friends preview (today's shared moods, links to `/friends`).
- Validate:
  - [ ] Matches the mockup at phone and desktop width, in both themes
  - [x] Autosave, mood sharing and goals still work exactly as before

**7.2b-3 Everything else**
- Build: Goals, History, Friends (feed posts), Settings, welcome, sign-in / sign-up, privacy, 404 and error pages in the new style, with a shared page header (small label + big title) and back/next pill links. Today's review cards become one "Time to review" card, with a tab per period (shortest first).
- Build: a real landing page for `kaizenlogs.com`: a modular journal for a clearer mind, better habits and getting 1% better every day. It has a preview of a day, the "37× in a year" kaizen idea, the sections you can pick, friends, privacy, and sign-up calls to action.
- Validate:
  - [x] Every page at 320px and 1280px, in both themes, with no sideways scrolling and no console errors
  - [ ] Keyboard only: tab through each page (the review tabs also move with the arrow keys)
  - [x] No page still uses the old black-and-white look
  - [x] Review card: writing in one tab, switching tabs and reloading keeps and saves it
  - [ ] You: the landing page reads right, and the pages look right on your phone and laptop

### 7.3 Privacy page
- Build: `/privacy` explains what's stored, what protects it and its honest limits (PLAN Privacy), what your friends can see (your username, display name and shared moods, nothing else), how to delete your account, and that journal content and moods are never sold or used for ads (PLAN decision 18). Linked from the landing page and settings.
- Validate:
  - [ ] Read it as a stranger would: is every claim true of the code?

### 7.4 Launch setup
- Build:
  - **One database for now (decided January 1, 2027).** Local development, the check scripts and the live site all share the one Supabase project. A separate dev project waits until other people use the app more: see *After v1*. Until then:
    - The check scripts only touch test accounts A, B and C, and clean up after themselves.
    - Run `npm run backup` before any migration that changes or removes data.
    - Test new features on the test accounts, not on real ones.
  - **`npm run backup`**, which runs `supabase db dump` against prod into a gitignored file (the database password is typed in, never stored). The free tier has no dashboard backups, so this is the only backup.
  - Keep using "expand, then contract" for migrations, and run `npm run backup` before any that changes or removes existing data (migrations that only add things don't need it).
  - **The domain `kaizenlogs.com`** (bought on Namecheap; you do these in the dashboards, in this order):
    1. **Email forwarding** (done): Namecheap → *Advanced DNS → Mail Settings* = Email Forwarding, and *Redirect Email*: `support` → `kaizenlogs.app@gmail.com`. It's `CONTACT_EMAIL` in `src/lib/site.ts`.
    2. **Vercel** → project → *Settings → Domains*: add `kaizenlogs.com`, and `www.kaizenlogs.com` redirecting to it.
    3. **Namecheap** → *Advanced DNS*: add exactly the records Vercel shows (usually an `A` record for `@` and a `CNAME` for `www`). Leave the mail records alone. Don't switch the nameservers to Vercel: that turns off Namecheap's email forwarding.
    4. Wait for Vercel to show the domain as valid. The SSL certificate is free and appears by itself.
    5. **Supabase** (prod) → *Authentication → URL Configuration*: Site URL `https://kaizenlogs.com`; add `https://kaizenlogs.com/**` to the redirect URLs. Keep the `vercel.app` and localhost ones.
    6. **Google Cloud** → OAuth consent screen: add `kaizenlogs.com` as an authorized domain, and set the home page to `https://kaizenlogs.com` and the privacy policy to `https://kaizenlogs.com/privacy`. The redirect URI stays the Supabase callback.
    7. **README**: change the "Live site" link to `https://kaizenlogs.com` (done).
- Validate:
  - [ ] Two-factor login is on for GitHub, Vercel, Supabase, Google Cloud, Namecheap and the app's Gmail
  - [ ] No service-role or secret key in the app, `.env.local` or Vercel (delete account uses the `delete_my_account` function instead)
  - [ ] `npm run backup` produces a dump, and git ignores it
  - [ ] Supabase is still on the free plan
  - [x] An email to `support@kaizenlogs.com` from another account arrives at the app's Gmail
  - [x] `https://kaizenlogs.com` opens the app with a padlock, and the `vercel.app` address still works
  - [x] `https://www.kaizenlogs.com` redirects to `https://kaizenlogs.com`
  - [x] On `kaizenlogs.com`: Google sign-in, and the sign-up confirmation and password-reset links, all come back to `kaizenlogs.com`

### 7.5 Live smoke test
- Validate on the live URL (`https://kaizenlogs.com`):
  - [ ] Google sign-in
  - [ ] Email sign-up with a real inbox: the confirmation arrives from your sender
  - [ ] Write an entry → refresh: it's saved
  - [ ] Your phone: sign in, and the entry shows
  - [ ] Add a friend between two live accounts: a shared mood shows in `/friends`
  - [ ] Delete that test account: zero rows left, and it disappears from its friend's list

**✅ Checkpoint 7: v1 is live.** Merge and tag `v1.0`.

**Note:** the free project pauses after ~1 week with no activity. Using the journal daily keeps it awake. If it pauses, unpause it from the dashboard.

---

## After v1

Each new feature (sharing goals, choosing modules, export…) gets its own mini-plan in this same format: steps → checks → checkpoint.

**Ready to go** (planned during Phase 4, set aside for v1):

### More sections: custom and new built-in (your request, January 1, 2027)
Two parts. Build custom sections first, because the built-in ones can reuse what it adds.

**Custom sections: make your own**
- Build: in Settings → Customize your day, add your own section: a name (for example "Workout", "Wins at work" or "Tomorrow I will") and a kind, either checklist, list or text, reusing the existing kinds and editors. Rename it or turn it off any time.
- Design sketch:
  - Definitions live per user, for example `user_settings.custom_sections` as `[{ id, label, kind }]`, checked by a schema and by size limits in the database.
  - Each custom section saves as an `entry_blocks` row with the type `custom_<id>`, inside the existing type check (`^[a-z][a-z_]{0,31}$`) and the 20 KB limit.
  - `user_settings.modules` lists them next to the built-in ones, so ordering and on/off already work.
  - Deleting a custom section retires it, like built-in ones: old days keep their text.
- Needs: one migration (the definitions column plus its checks), with a walk-through before it runs and a backup first.
- Validate:
  - [ ] Add "Workout" as a checklist: it shows on today, saves, and keeps its place in the order
  - [ ] Renaming it keeps what you wrote; turning it off and on again brings it back
  - [ ] Another account can't see or write your custom sections (rls-check)
  - [ ] A name that's too long, too many sections, or an unknown kind is refused, in the app and in the database

**New built-in sections**
- Candidates, each its own small build (a new kind and editor, or one registry line if an existing kind fits):
  - **Habit tracker:** the same few habits every day, ticked off, with a per-habit streak.
  - **Sleep:** hours and quality.
  - **Water:** a count of glasses.
  - **Workout log:** what you did and for how long.
- Pick which ones first when we get here. A new module of an existing kind needs no database change.
- Validate each: it saves and reloads, it's off by default for existing users, and Settings can turn it on.

### A separate dev database (when more people use it)
- Build: a second free Supabase project for development. Delete the old `ubdbqorbdsxrttsmoikc` project first, to free the slot. Run every migration in order, point `.env.local` at it, recreate test accounts A, B and C, set its Site URL to `http://localhost:3000`, and run the check scripts only there.
- Why wait: while you're the main user, a second project is extra setup that protects little. Once friends rely on the app, testing against their data becomes the bigger risk.

### Encrypt journal content (server-side)
When: before strangers can sign up (sharing the app publicly), or before calling the app encrypted (PLAN decision 19). Server-side and content only (decisions 16, 19); the reasoning is in ARCHITECTURE.md.
1. **Crypto module:** `src/features/encryption/`, AES-256-GCM with Node's crypto, a fresh 12-byte IV per save, the block's user, entry and section bound as associated data, keys from server-only `JOURNAL_KEY_<id>` env vars (32 bytes; highest id encrypts). Tests: round trip; a changed byte, IV or key fails; a block moved to another user, entry or section fails; same data encrypts differently; missing or short keys fail clearly. Pause for review.
2. **The key:** you generate it (`openssl rand -base64 32`), keep a copy in a password manager, and add it to `.env.local` and Vercel. Never in the chat, the repo or the database. Losing it loses the journal.
3. **Expand:** a migration adds `ciphertext`, `iv` and `key_id` beside `data`, deleting nothing.
4. **Encrypt saves, decrypt loads:** old plaintext rows are re-encrypted in the background as they're opened. `/security-review`, then merge.
5. **Contract:** once a count shows no plaintext left, back up and drop `data`.
- Validate: the Table Editor shows only ciphertext, and every page looks exactly as before.

### A key per user (after encryption, when others use the app)
- Build: a `user_keys` table holding each user's random key, encrypted by `JOURNAL_KEY_<id>` (envelope encryption). Blocks are re-encrypted with the user's key as they're saved, like 5.4.
- Why: replacing the master key only re-encrypts the small user keys, and a user's key could later be locked by their own passphrase instead (opt-in end-to-end) without touching their entries.
- Not a fix for old backups: a backup still holds the wrapped key, and the master key still exists. Making deleted accounts unreadable in backups needs keys stored outside the database (a key service).

### Cravings + insights
- Build: a "What are you craving?" module (a list like any section; ties to the cue → craving → response → reward loop from *Atomic Habits*). An insights card finds patterns on the server, e.g. "You crave sugar most on days you feel stressed." Insights are shown only to you, never sold or used for ads. A possible Pro feature.
- Later and opt-in only: AI-written insights send text to an AI service, so only when you tap "Analyze this month" and are told what's sent.
- Validate:
  - [ ] No craving text appears in logs or in any third-party request

### Link a priority to a goal (optional)
- Build: each priority row gets a small "Goal" picker listing this month's, quarter's and year's goals (or none). Stored as an optional `goalId` on the checklist item. `/goals` shows "worked on N days" per goal, counted from linked priorities.
- Test: a priority without a goal saves exactly as before; a link to a goal that was later removed shows as unlinked, not an error.
- Validate:
  - [ ] Link a priority today and one yesterday to the same goal: the goals page says 2 days
  - [ ] Unlinking drops the count

