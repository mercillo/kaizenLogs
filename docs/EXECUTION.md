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
- **Email:** Supabase's built-in sender until Phase 7, then a free-tier sender (e.g. Resend).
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

**Note for Phase 5:** after encryption the server can't read what's inside a section (PLAN decision 16), so the looking-back card, goals, the "x/y done" count and reviews decrypt in the browser. Streaks and the calendar only need dates, which sections exist and moods, so they still work on the server.

**✅ Checkpoint 4:** the plain-text app is complete. Commit. This is the last safe point before encryption changes the data format.

---

## Phase 5 — Encryption

The biggest phase, so it has the most pauses.

### 5.1 Crypto library (no UI)
- Build: `src/features/encryption/*` with Web Crypto: create a journal key, derive a key from a passphrase (PBKDF2 with a high iteration count), wrap and unwrap the journal key, encrypt and decrypt a block (AES-GCM, a fresh IV each time), and generate and format a recovery key.
- Test (`crypto.test.ts`, Node has Web Crypto built in):
  - [ ] Encrypt → decrypt returns the original data
  - [ ] The wrong passphrase fails to unwrap
  - [ ] Changing one byte of the ciphertext makes decrypt fail
  - [ ] Two encryptions of the same text produce different ciphertext
  - [ ] The recovery key unwraps the same journal key
- **Pause:** review this code carefully. It's the core of the privacy promise.

### 5.2 Migration: keys + ciphertext (expand)
- Build: `0005_encryption.sql` adds `user_keys` with RLS, adds `entry_blocks.ciphertext` + `iv` (both empty allowed), and lets `data` be empty too, with a check that each row has `data`, or `ciphertext` + `iv`, or both (both happens when live saves a section the branch wrote). **Nothing is deleted**, so the live site keeps working on `main`'s code while Phase 5 is built (dev is shared with it; see Phase 7's "expand, then contract").
- From here the branch only reads and writes `ciphertext` (and sets `data` to null when it saves); old plaintext rows look empty to it.
- Known overlap while both versions run: a section saved by the branch looks empty on the live site (`main` skips blocks it can't parse; no crash). Editing or emptying that same section on live overwrites or deletes it. Only the test accounts are affected, so don't use the same account on both for the same day.
- **Pause:** review the SQL, then run it on dev.
- Validate:
  - [ ] `user_keys` has RLS enabled
  - [ ] The live site still saves and loads
  - [ ] Re-run `npm run rls-check` (updated for `user_keys`): all checks pass

### 5.3 First-time setup
- Build: `/unlock` in setup mode. Choose a passphrase (typed twice, with a minimum length), then show the recovery key with a "copy" button. The user must confirm "I saved it" to continue. Store the wrapped key, and keep the journal key in IndexedDB as non-extractable.
- Validate:
  - [ ] A new account is sent to setup before it can open `/today`
  - [ ] A `user_keys` row appears, and it contains no passphrase
  - [ ] You can't skip past the recovery key screen

### 5.4 Unlock on a new device + sign out
- Build: `/unlock` in unlock mode. If the device has no key, any journal page goes here first. Signing out deletes the key from IndexedDB.
- Validate:
  - [ ] Incognito window → sign in → asked for the passphrase → journal opens
  - [ ] A wrong passphrase shows a clear error
  - [ ] After unlocking once, refreshing and reopening don't ask again
  - [ ] After signing out, DevTools → Application → IndexedDB shows no key

### 5.5 Encrypt saves, decrypt loads
- Build: autosave runs Zod, encrypts and then sends. The day page and history decrypt in the browser. The server only checks that the date, type, size and IV format are valid.
- Validate:
  - [ ] Table Editor → `entry_blocks` shows only scrambled `ciphertext`, with nothing readable
  - [ ] Network tab → the save request payload contains no readable text
  - [ ] Everything from 3.5 (autosave checks) still passes
  - [ ] An entry written in one browser shows up correctly in another after unlocking

### 5.6 Recovery
- Build: "Forgot passphrase?" → enter the recovery key → choose a new passphrase. This re-wraps the journal key; entries are not re-encrypted.
- Validate:
  - [ ] The recovery key unlocks, the new passphrase works and the old one doesn't
  - [ ] All old entries still open
  - [ ] **Resetting the login password (1.3) doesn't affect the journal**

Run `/security-review` on the encryption code, commit, then push, PR and merge, so the live site runs the encrypted code before 5.7.

### 5.7 Remove the plaintext (contract)
- Only after Phase 5 is merged and the live site runs it.
- Optional: export your plaintext entries to a local JSON file first (gitignored, never committed). It's a copy to keep, not something to import back.
- Build: `0006_drop_plaintext.sql` deletes rows that still have `data`, drops the `data` column, and makes `ciphertext` + `iv` required. Entries written before Phase 5 went live are gone (test data; plaintext is never migrated). From here the project holds only encrypted content and becomes the real journal (PLAN decision 17).
- **Pause:** back up, review the SQL, then run it.
- Validate:
  - [ ] `entry_blocks` has no `data` column, and every row has `ciphertext` + `iv`
  - [ ] The live site still saves and loads
  - [ ] `npm run rls-check`, `save-check` and `limits-check` pass

**✅ Checkpoint 5:** you can't read the journal from the database. Commit.

---

## Phase 6 — Connections & mood

See *Connections & mood* in [PLAN.md](PLAN.md). Only mood is ever shared, never journal content.

### 6.1 Profiles + usernames
- Build: `supabase/migrations/0007_social.sql`, part 1: `profiles` with RLS, and a `find_profile(username)` function that returns one exact match only. Pick a username and display name on the first visit to `/people`.
- **Pause:** walk through the SQL before running it.
- Test: username rules (lowercase, 3–20, `a–z 0–9 _`, reserved names like `admin` rejected).
- Validate:
  - [ ] Two accounts can't take the same username, in any letter case
  - [ ] With the publishable key, listing `profiles` returns only your own row

### 6.2 Connections
- Build: `connections` with RLS. Send a request by exact username, accept, decline, cancel, remove. Decide whether v1 needs blocking (PLAN decision 13).
- Validate:
  - [ ] A request shows up for the other person only
  - [ ] Only the addressee can accept; the requester can't accept their own request
  - [ ] You can't connect to yourself, or create a second row for the same pair
  - [ ] Removing a connection works from either side and isn't announced

### 6.3 Mood + sharing choice
- Build: sharing for the `daily_moods` table from 3.9: a read policy for accepted connections when `shared` is true, plus `user_settings.mood_sharing` (`ask` / `always`). The mood picker gets the share choice. With *ask*, it asks "Share with your connections?" after you pick; with *always*, it shares and shows "Shared · unshare". 
- Validate:
  - [ ] Picking a mood twice on the same day updates it
  - [ ] *Ask every time* asks; *always share* doesn't; either way you can unshare one day

### 6.4 `/people` feed
- Build: the feed ("Marky feels sad today"), pending requests, and the connect box.
- Validate:
  - [ ] Shows today's or yesterday's shared moods from connections, newest first
  - [ ] Unshared days and people with nothing shared don't appear
  - [ ] Works at phone width

### 6.5 Prove it with RLS
- Build: extend `npm run rls-check` with a third test account, C.
- Validate (the script prints pass/fail for each):
  - [ ] A and B connected: B sees A's **shared** mood, and **not** an unshared one
  - [ ] C (a stranger) sees nothing of A: no profile, no mood, no connections
  - [ ] A pending request shows no mood in either direction
  - [ ] After removing, B loses access straight away
  - [ ] Nobody can read anyone else's journal tables, connected or not

**✅ Checkpoint 6:** you and a friend can connect and see each other's shared mood, and nothing else. Commit.

---

## Phase 7 — Settings, privacy, deploy

### 7.1 Settings + delete account
- Build: `/settings` with username and display name, mood sharing, time zone, sign out and delete account (type "delete" to confirm). Deleting runs on the server with the service-role key, the only place it's used.
- Validate:
  - [ ] Changing the time zone changes what `/today` opens
  - [ ] Deleting a test account leaves **zero rows** for it in every table, and in `auth.users`
  - [ ] The deleted account can't sign in, and its device key is cleared
  - [ ] Other accounts are untouched

### 7.2 Privacy page
- Build: `/privacy` explains what's encrypted, what the server can see (dates, section types, username, connections, moods), what your connections can see (your username, display name and shared moods, nothing else), what happens if you lose your passphrase and recovery key, and how to delete your account, and that journal content and moods are never sold or used for ads (PLAN decision 18).
- Validate:
  - [ ] Read it as a stranger would: is every claim true of the code?

### 7.3 Production setup
- Build: the one Supabase project is prod (PLAN decision 17). Set up a free-tier email sender (e.g. Resend) as Supabase SMTP. Add `npm run backup`, which dumps the database to a gitignored file (the database password is typed in, never stored in the repo). Delete test data you don't need.
- Keep using "expand, then contract" for migrations: add new columns and rules first, ship the code that uses them, remove old ones in a later migration. Back up before each one.
- Validate:
  - [ ] Two-factor login is on for GitHub, Vercel, Supabase and Google Cloud
  - [ ] The service-role key is a server-only env var (no `NEXT_PUBLIC_` prefix)
  - [ ] `npm run backup` produces a dump, and git ignores it
  - [ ] Supabase still shows the free plan

### 7.4 Live smoke test
- Validate on the live URL:
  - [ ] Google sign-in
  - [ ] Email sign-up with a real inbox: the confirmation arrives from your sender
  - [ ] Passphrase setup → write an entry → refresh: it's saved
  - [ ] A second device (your phone): unlock, and the entry shows
  - [ ] The Table Editor shows only ciphertext
  - [ ] Connect two live accounts: a shared mood shows in `/people`
  - [ ] Delete that test account: zero rows left, and it disappears from its connections

**✅ Checkpoint 7: v1 is live.** Merge and tag `v1.0`.

**Note:** the free project pauses after ~1 week with no activity. Using the journal daily keeps it awake. If it pauses, unpause it from the dashboard.

---

## After v1

Each new feature (sharing goals, choosing modules, export…) gets its own mini-plan in this same format: steps → checks → checkpoint.

**Ready to go** (planned during Phase 4, set aside for v1):

### Cravings + insights
- Build: a "What are you craving?" module (a list, encrypted like every section; ties to the cue → craving → response → reward loop from *Atomic Habits*). An insights card works out patterns **in the browser** after unlocking, e.g. "You crave sugar most on days you feel stressed." The server never sees cravings or insights. A possible Pro feature.
- Later and opt-in only: AI-written insights would send text to an AI service, so only when you tap "Analyze this month" and are told what's sent.
- Validate:
  - [ ] The Network tab shows no craving text or insights leaving the browser

### Link a priority to a goal (optional)
- Build: each priority row gets a small "Goal" picker listing this month's, quarter's and year's goals (or none). Stored as an optional `goalId` on the checklist item. `/goals` shows "worked on N days" per goal, counted from linked priorities.
- Test: a priority without a goal saves exactly as before; a link to a goal that was later removed shows as unlinked, not an error.
- Validate:
  - [ ] Link a priority today and one yesterday to the same goal: the goals page says 2 days
  - [ ] Unlinking drops the count

