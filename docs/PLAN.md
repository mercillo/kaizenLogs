# KaizenLogs — Plan

**Status:** plan settled (2026-12-18). Next: Milestone 0. Step-by-step build order with checks: [EXECUTION.md](EXECUTION.md).

A small daily journal inspired by _Chop Wood, Carry Water_: gratitude, reflection and getting a little better each day. Plus a tiny social layer: connect with people you know and see how they feel today, so you can reach out in real life.

**Why a rebuild:** the first attempt (now `kaizenlogsOld`) planned 12 tables, versioned templates, presets, admin roles, an AI prompt, streak rules and Docker, across 9 milestones. It stalled at the database step. This version ships something small that works, then adds one feature at a time.

---

## Stack

| Part | Choice | Why |
|---|---|---|
| App | Next.js 16 (App Router) + TypeScript | Pages and server code in one project |
| Database + login | Supabase (Postgres + Auth) | Already familiar; Auth handles Google sign-in and sessions |
| Validation | Zod | Same rules on the form and the server |
| Styling | Tailwind, mobile-first | Design for phones first, then add larger-screen styles. No component library to start with |
| Tests | Vitest | Fast unit tests for helpers and rules |
| Hosting | Vercel | Deploys on every push to `main` |

**Environments:** one hosted Supabase project, used by local dev and the live site (decision 17). No Docker. Test accounts are kept apart from real ones by RLS. Because migrations run against the real journal, **back up the database before each migration** (the free tier has no restorable backups). Add a separate dev project if other people start using the app.

---

## Version 1 scope

**In:** sign in (Google or email), write and edit any day's entry from the default modules, autosave, see past entries, end-to-end encryption, **usernames, connections and a mood feed**, delete account, privacy page, sign out.
**Out, for now:** choosing/reordering modules (the `user_settings` column exists, but no UI), user-made modules, streaks, goals (and sharing them), messaging, comments or likes, AI prompts, admin roles, export, dark mode.

### Pages

| Page | Who can see it | What it does |
|---|---|---|
| `/` | Everyone | Short intro + "Sign in" button. Signed-in users go to `/today` |
| `/login` | Everyone | "Continue with Google", or email + password. Links to sign-up and "forgot password" |
| `/signup` | Everyone | Email + password sign-up; sends a confirmation email |
| `/forgot-password`, `/reset-password` | Everyone | Request a reset link; set a new password |
| `/auth/callback` | (not a page) | Google sends you back here; it creates the session cookie |
| `/auth/confirm` | (not a page) | Links in confirmation and reset emails land here |
| `/unlock` | Signed in | Shown once per device: enter journal passphrase (or set one up on first use; shows the recovery key) |
| `/today` | Signed in | Redirects to `/day/<today in your time zone>` |
| `/day/[date]` | Signed in | One day's entry. Any past day or today is editable; future dates are refused. Autosaves |
| `/goals` | Signed in | This year's, quarter's and month's goals (collapsible), with statuses, optional due dates and a "How did it go?" review for each. Previous/next, and the next period open so you can plan ahead |
| `/history` | Signed in | Current streak and days written this month, and a month calendar with written days marked; each day opens `/day/[date]` |
| `/people` | Signed in | Today's moods from your connections, plus requests to accept and a box to connect by exact username. Asks you to pick a username on first visit |
| `/settings` | Signed in | Username and display name, mood sharing (*ask every time* or *always share*), time zone, sign out, **delete account** (type "delete" to confirm; removes every row via cascade) |
| `/privacy` | Everyone | Privacy policy: what's encrypted, what the server and your connections can see, what happens if you lose your passphrase |

### How login works

```mermaid
sequenceDiagram
  participant U as You
  participant App as Next.js app
  participant G as Google
  participant S as Supabase Auth
  U->>App: Click "Continue with Google"
  App->>S: Start Google sign-in
  S->>G: Redirect to Google
  G->>S: You approve
  S->>App: /auth/callback?code=...
  App->>S: Trade the code for a session
  App->>U: Set session cookie, go to /today
```

After that, `proxy.ts` checks the cookie on every request. If there's no session, you go to `/login`.

**Email + password** goes through Supabase Auth too: sign up → confirmation email → `/auth/confirm` → session. Prod needs a real email sender (e.g. Resend) set as Supabase's SMTP; the built-in one is rate-limited and for testing only.

**The login password and the journal passphrase are separate.** Resetting a forgotten login password must not lock anyone out of their journal.

### Modules (what you write each day)

Each day is an **entry** made of **blocks**. Each block is one **module** (a section of the page). Modules are defined **in code**, not in the database, so adding one needs no migration.

Default template (based on a paper daily journal):

Every module is built from a **kind**: a reusable data shape plus its editor. Each section's data is always an object, so a field can be added later without breaking saved data.

| Kind | Data | Editor |
|---|---|---|
| `checklist` | `{ items: { text, done }[] }` | Rows with a tick box |
| `list` | `{ items: string[] }` | Rows of text |
| `text` | `{ text }` | One text box |
| `prompted` (3.7) | `{ promptId, prompt, text }` | The day's prompt above a text box |

| Module | Kind | Notes |
|---|---|---|
| `priority` | checklist, up to 3 | |
| `grateful` | list, up to 3 | |
| `affirmation` | text | |
| `highlights` | list, up to 3 | |
| `learned` | text | |
| `lesson` | prompted (from 3.7) | Shown as **"Reflection"**: answers the day's prompt, e.g. "Name a childhood memory you really enjoyed." The prompt is saved with the answer |

```ts
// src/features/entries/modules/registry.ts
export const modules = {
  priority:    checklist({ label: "Priorities of the day" }),
  grateful:    list({ label: "I am grateful for" }),
  affirmation: text({ label: "Daily affirmation", maxLength: 300 }),
  // ...
};
```

- **Adding a module** is one line in the registry. **Adding a kind** is a folder entry in `modules/kinds/` (data + editor) and one `case` in `module-editor.tsx`; TypeScript fails the build if a kind has no editor.
- **Never delete a module**: mark it `retired: true`. Days that already have it still show it; new days don't. Its key is never reused.
- New users get the full default template; they can switch modules off and reorder them.
- **Reflection prompts** are a static list in code that we write ourselves. Many put ideas from books (*Atomic Habits*, *The Courage to Be Disliked*, *Chop Wood Carry Water*) into our own words and credit the book; we never copy a book's text. The date picks one, so it's the same for everyone that day. A "Different prompt" button picks another. The prompt shown is saved with the answer, so editing the list never changes old entries.
- **How are you feeling?** A mood picker at the top of each day, saved in `daily_moods` (not a module). Private until Phase 6 adds sharing.
- **Quote of the day** at the top of the day page. A static list in code, picked by date. Nothing stored. Short quotes (two sentences at most, a handful per book) from the books the app draws on, credited with author and book, with wording checked against reliable sources. If the app ever charges money, review this list: quoting books in a product is less clearly fair use than quoting them for free.
- Later, if users can create their own modules, add a `modules` table and point `entry_blocks.type` at it.

### Goals (Phase 4)

- **Yearly, quarterly and monthly goals**: short lists (up to 10 a year, 5 a quarter, 5 a month). Quarters are calendar quarters (Q1 = Jan–Mar), the same everywhere. Each goal has a **status** (*not started*, *in progress*, *done*, *dropped*) and an optional **due date**; without one, the end of its period is the deadline. No "why" field.
- **One `/goals` page** for setting and editing them: this year, quarter and month as collapsible cards, with previous/next, and the next period open so you can plan ahead.
- **On the day page**, a small "Your goals" card, collapsed by default and read-only, with an "Edit goals" link. Writing your day stays uncluttered.
- **Reviewing a period, two ways:** each month, quarter and year has a "How did it go?" box on `/goals`, usable any time; and in the last 3 days of a period and the first 3 of the next, the day page shows a review card ("January in review") with its goals to update and that box.
- **Later (after v1): optional link from a daily priority to a goal** (`goalId` on the priority), so `/goals` can show how many days you worked on each goal. Goal ids are already stable, so it can be added without changing saved goals.
- **Stored like the journal:** a month, quarter or year is an `entries` row with `period` set, and its goals and review are blocks (a new `goals` kind, `{ items: [{ id, text, status, due }] }`, and a text block). So autosave, write limits, RLS and Phase 5 encryption cover goals with no extra code, and a weekly review could be added the same way. Goal ids are random and never reused, so links survive rewording and reordering.

### Data

Supabase already has a users table (`auth.users`). The app adds:

**`entries`**: one per user per day, month, quarter or year

| Column | Meaning |
|---|---|
| `id` | Entry ID |
| `user_id` | Whose entry (links to `auth.users`) |
| `period` | `day`, `month`, `quarter` or `year` (added in Phase 4, migration 0004; existing rows are `day`) |
| `entry_date` | Which day, or the first day of the month or year; `unique (user_id, period, entry_date)` |
| `created_at`, `updated_at` | When it was created and last edited |

**`entry_blocks`**: one per module used that day

| Column | Meaning |
|---|---|
| `id` | Block ID |
| `entry_id` | Which entry (links to `entries`) |
| `user_id` | Whose block. Copied from the entry so RLS is a simple `user_id = auth.uid()`; a foreign key on `(entry_id, user_id)` keeps it matching the entry |
| `type` | Module key, e.g. `grateful`; `unique (entry_id, type)`. Page order comes from `user_settings.modules` |
| `ciphertext`, `iv` | The block's content, encrypted in the browser (see Privacy). Before Milestone 5 this is a plain `data jsonb`; during Milestone 5 both exist, and `data` is dropped at the end (see Privacy) |

**`user_settings`**

| Column | Meaning |
|---|---|
| `user_id` | Whose settings |
| `modules` | `text[]`: enabled modules, in order. Default = full template |
| `time_zone` | IANA name, e.g. `America/Los_Angeles`. Detected from the browser at sign-up |

**Time:** timestamps (`created_at`, `updated_at`) are stored in UTC. `entry_date` is a plain calendar date that is **never converted**: it's the day as the user lived it. "Today" = the current date in `user_settings.time_zone`.

**`user_keys`**: see Privacy

- **One entry per user per day:** saving again updates it.
- **Row Level Security (RLS)** on every table: the database only returns your own rows. This works because queries run as the signed-in user, not with a secret key.
- **Write limits in the database** (migration 0002): entries only from the day you joined to today, at most 20 sections a day, at most 120 writes a minute per person. They're triggers, not app code, because anyone signed in can call Supabase's API directly and skip our server. The counters live in a `private` schema the API doesn't expose.

### Privacy & encryption

**Goal: the app owner cannot read what users write.** Encrypting on the server doesn't achieve that (the server holds the key), so journal content is **end-to-end encrypted** in the browser. This matches what dedicated journal apps do (Day One, Apple Journal, Standard Notes).

1. On first use, the user sets a **journal passphrase** (separate from Google login, which gives us no secret to build a key from).
2. The browser creates a random **journal key** and locks it with a key derived from the passphrase (Web Crypto: PBKDF2 → AES-GCM).
3. Only the locked key is stored (`user_keys`). Each block is encrypted before it's sent.
4. A **recovery key** is shown once at setup. It also unlocks the journal key.
5. New device: enter passphrase once → the key is kept on that device (IndexedDB, as a non-extractable `CryptoKey`) → the journal opens without a lock screen from then on. Signing out deletes it from the device.

**`user_keys`**: `user_id`, `kdf_salt`, `kdf_iterations`, `wrapped_key`, `wrapped_key_iv`, `recovery_wrapped_key`, `recovery_iv`

**What's encrypted and what isn't** (decision 16): encrypt **what you write**, leave **when you wrote** readable.

| Encrypted (only you can read it) | Readable by the server, on purpose |
|---|---|
| Every block's content, as one unit: section text, list items, checklist ticks, the prompt you answered, goal text, status and due dates, reviews | Which days, months, quarters and years have entries, and which sections each has (calendar, streak, write limits) |
| | Block sizes |
| | Your mood for each day (connections read it; see Connections & mood) |
| | Account details: settings, time zone, join date, and the social layer (username, display name, connections) |

Counts like a goal card's "x/y done" are worked out in the browser after decrypting. `/privacy` says it plainly: *"We can't read what you write. We can see which days you wrote and your mood."*

**Tradeoffs we accept:**
- Lost passphrase **and** lost recovery key = journal gone. The UI must say this plainly.
- Zod checks on content run in the browser; the server only checks sizes and formats.
- No server-side search, stats or AI over the text. Those would have to run in the browser.
- We serve the JS, so a hacked deploy could steal passphrases. Two-factor login on GitHub, Vercel and Supabase is required.

**Also:** never log entry content or decrypted data, including in error messages. **No ad or analytics SDKs, tracking pixels or third-party scripts** on journal pages: any outside script can read the page after it's decrypted, and that's how most apps leak data. If usage stats are ever added, use ones that don't track individuals, and list them on `/privacy`.

### How a save works

**Autosave, one section at a time.** There's no save button.

```
type in a section → ~1s after typing stops (or on leaving the field / closing the tab)
→ Zod check for that module (browser) → encrypt that block (browser)
→ server action → check date + sizes → upsert that one block (as you, so RLS applies)
→ section shows "Saved ✓"  (or "Couldn't save · retry")
```

- Each section shows its own status: *Saving…*, *Saved ✓* or *Couldn't save · retry*.
- The server checks the date: it must be a real date, and not after today in the user's time zone.
- Two tabs editing the same section: last save wins (fine for v1).

### Connections & mood

**Goal:** see how the people you know feel today, so you can reach out in real life. The feed shows **only** mood ("Marky feels sad today"), never journal content.

**Rules**
- **Both people must accept.** A request stays pending until the other person accepts. No followers.
- **Find people by exact username only.** No search, no suggestions, no public profiles.
- **Mood is a fixed list** (draft: happy, calm, grateful, tired, stressed, anxious, sad, angry), not free text. Nothing private can leak through it, and it needs no moderation.
- **You choose whether to share each day.** Setting: *ask every time* (default) or *always share*. Either way, you can unshare a single day.
- **Removing a connection is silent.** The other person isn't notified and loses access straight away.
- Mood is **not encrypted**, since connections must read it. The journal stays encrypted. `/privacy` says this plainly.

**Tables** (`daily_moods` arrives in migration 0003 in Phase 3, private only; the rest in migration 0007)

| Table | Columns | Who can read it (RLS) |
|---|---|---|
| `profiles` | `user_id`, `username` (unique, lowercase `a–z 0–9 _`, 3–20), `display_name` (1–40) | You, and your accepted connections. Connecting looks up one exact username through a function, so nobody can list all users |
| `connections` | `requester_id`, `addressee_id`, `status` (`pending` / `accepted`), `created_at`, `accepted_at`. One row per pair; can't connect to yourself | Only the two people in it. The requester creates it; only the addressee can accept; either can delete (decline, cancel, remove) |
| `daily_moods` | `user_id`, `mood_date`, `mood`, `shared`, `updated_at`. One per user per day | You; your accepted connections, only when `shared` is true |
| `user_settings` | + `mood_sharing` (`ask` / `always`, default `ask`) | You |

Mood lives in its own table, not in `entry_blocks`, so no rule ever opens the journal tables to anyone else.

**Feed:** each accepted connection's most recent shared mood from today or yesterday (their date), newest first. People with nothing shared don't appear. Later: share goals the same way.

---

### Later: making money (not in v1)

Not planned yet. What's allowed (decision 18):

- **Never sell journal content or moods, and never show ads targeted at them** (cravings, moods, anything you wrote). It would break the encryption promise, and mental-health data is the most tightly regulated kind (FTC actions against BetterHelp, GoodRx and Flo; Washington's My Health My Data Act; GDPR; California's opt-out).
- **Paid plans are the main model:** a subscription or one-time "Pro" (extra modules, insights, export, themes).
- **Sponsors are fine if everyone sees the same thing**, nothing about the user picks them, and they're labeled (e.g. a sponsored prompt pack, or a book recommendation beside its quote).
- **Book affiliate links are fine:** the quotes already credit a book, so a "Get the book" link with an affiliate tag fits. Same link for everyone, no personal data.
- **Any data sharing is opt-in only:** off by default, the app works the same without it, can be turned off any time, aggregate counts only (never what you wrote), never to advertisers. A required "agree to data sales" step is not allowed: for health data, consent only counts if you can say no.
- **Legal review before any of it.**

Paid plans, when they come:

- **A user's plan never goes in `user_settings`:** users can update their own settings row. Plans go in their own table (e.g. `subscriptions`) that users can read but only the server writes, from a payment webhook.
- **Limits live in one config** (e.g. `plans = { free: { maxModules: 5 }, pro: { … } }`), and **the server enforces them** in its actions. The page only shows them.
- **Gate modules and features, not items inside a section.** After encryption the server can't see inside a section, so item limits could only be enforced in the browser and bypassed. Module types stay visible, so module limits are enforceable.
- **Downgrades never hide or delete anything:** everything already written stays readable; only adding more is blocked.
- **Hosting changes once you charge:** Vercel Hobby is non-commercial only (Pro ≈ $20/mo); Supabase Pro (≈ $25/mo) avoids paused projects; Stripe takes a cut per payment.

## Open decisions

| # | Decision | Options | Recommendation |
|---|---|---|---|
| 1 | ~~What you write each day~~ | **Decided:** modular blocks with a default template (see Modules) | |
| 2 | ~~Login method~~ | **Decided:** Google + email/password | |
| 3 | ~~Must-haves for v1~~ | **Decided:** this plan, plus (2026-12-24) a calendar, looking back and streaks in Phase 4; badges and rewards after v1 | |
| 4 | ~~Time zone for "today"~~ | **Decided:** per user, detected from the browser; `entry_date` is never converted | |
| 5 | ~~Editing past days~~ | **Decided:** any day from the day you joined up to today; no future days. Enforced in the database too (2026-12-24) | |
| 6 | ~~How long the journal stays unlocked~~ | **Decided:** passphrase once per device, then remembered until sign-out | |
| 7 | ~~Saving~~ | **Decided:** autosave per section, with a status on each | |
| 8 | ~~Deleting your account~~ | **Decided:** delete button in v1 (`/settings`); all rows cascade from `auth.users` | |
| 9 | ~~Privacy policy page~~ | **Decided:** `/privacy` before prod; explains the encryption promise | |
| 10 | ~~How people connect~~ | **Decided (2026-12-24):** both must accept; find by exact username only | |
| 11 | ~~Sharing mood~~ | **Decided (2026-12-24):** choose each day; setting for *ask every time* or *always share*; only mood is shared | |
| 12 | ~~Mood list~~ | **Decided (2026-12-24):** happy, calm, grateful, tired, stressed, anxious, sad, angry; checked by the database | |
| 13 | Blocking | Removing is enough for v1, or add block so a removed person can't send a new request | Decide at 6.2 |
| 14 | ~~What counts as a completed day~~ | **Decided (2026-12-24):** you wrote anything at all, even just a mood. Stats: current streak and days written this month only (no priorities count) | |
| 15 | ~~Goals~~ | **Decided (2026-12-24):** yearly, quarterly and monthly; status + optional due date (no "why"); one `/goals` page, collapsed card on the day page; review any time on `/goals` and via a card at each period's end; built on `entries.period`. Linking a priority to a goal moved to after v1 | |
| 16 | ~~What to encrypt~~ | **Decided (2026-12-24):** content only. Every block's content is encrypted; dates, which sections exist, block sizes and moods stay readable, so the calendar, streak, write limits and the mood feed keep working on the server. Plaintext journal data is never migrated: entries written before Phase 5 is live are test data, deleted at 5.7 (optional export first) | |
| 17 | ~~Dev and prod databases~~ | **Decided (2026-12-28):** one Supabase project, since you're the only user. After 5.7 it holds only encrypted content and becomes the real journal. Back up before each migration. Add a dev project if others join | |
| 18 | ~~Making money~~ | **Decided (2026-12-28):** paid plans, plus sponsors everyone sees the same way. Never sell or target ads on journal content or moods; any data sharing opt-in and aggregate only (see Later: making money) | |

Decision 13 is still open; it isn't needed before Phase 6.

---

## Milestones

Each one ends with something you can run, plus a check that it works.

| # | Milestone | What gets built | Done when | What you learn |
|---|---|---|---|---|
| 0 | **Setup** | Supabase dev project, Google OAuth redirect URLs, `.env.local` | Keys in place, app starts | Where keys go and why the secret key stays server-only |
| 1 | **Login** | `/login`, callback, `proxy.ts`, sign out (copied from the old version); then sign-up, email confirmation, forgot/reset password | You can sign in and out locally with Google and with email | OAuth flow, session cookies, protecting routes, email auth flows |
| 2 | **Database** | `entries`, `entry_blocks`, `user_settings` + RLS (walked through together before running) | A second account can't see your rows | Tables, unique constraints, RLS policies |
| 3 | **Today page** | Module registry, form, Zod, server action, save + edit (plain `data jsonb`, dev only) | Entry saves and survives a refresh | Server actions, validation on both sides |
| 4 | **History + goals** | Calendar, looking back (1 week / 1 month / 3 months / 1 year ago); yearly, quarterly and monthly goals with reviews; streaks and stats | Past days show on the calendar; goals can be set ahead and reviewed; streaks match by hand | Date maths, aggregating, empty states, evolving a schema |
| 5 | **Encryption** | `user_keys`, passphrase setup, unlock, encrypt/decrypt blocks, recovery key | DB shows only ciphertext; entries open on a second browser with the passphrase | Web Crypto, key derivation, key wrapping |
| 6 | **Connections & mood** | `profiles`, `connections`, `daily_moods` + RLS, username, requests, mood picker with share choice, `/people` feed | A connection sees your shared mood; a stranger, a pending request and an unshared day see nothing | RLS across users, security-definer functions, privacy by design |
| 7 | **Deploy** | `/settings` (delete account), `/privacy`, email sender (SMTP), backups | Works on the live URL with Google and email sign-in; deleting a test account leaves no rows | Env vars per environment, OAuth redirect URLs for prod |
| 8+ | **One feature at a time** | Sharing goals → choosing modules → weekly reviews → … | Each ships on its own | — |

---

## Folder structure

Organized **by feature**: everything about one part of the app lives together.

```
src/
  app/                 Routes only. Pages stay thin and use code from features/
    (auth)/            Signed-out pages: /login, /signup, ...
    (app)/             Signed-in pages: /today, /history, ...
    auth/callback/     Where Google sends people back
  features/
    auth/              Sign-in, sign-out, session checks
      components/      UI used only by this feature
    entries/           Journal entries: dates, saving, and modules/ (registry.ts lists the sections of a day; kinds/ holds each data shape + its editor)
    settings/          Your settings: time zone, and later modules and mood sharing
  components/ui/       Shared UI used by more than one feature (Button, ...)
  lib/supabase/        Shared Supabase client
  proxy.ts             Runs before each page: refreshes the session, guards routes
supabase/migrations/   Every database change, as SQL
docs/                  This plan and the build steps
```

Rules:
- Folders in `(parentheses)` group pages without changing the URL.
- `features/` never imports from `app/`. `lib/` never imports from `features/` or `app/`.
- Tests sit next to the file they test (`dates.ts`, `dates.test.ts`).
- Add a folder when there's a file to put in it, not before. Shared UI goes in `src/components/ui/` once two places need it.
