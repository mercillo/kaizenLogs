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

**Environments:** one hosted Supabase project, used by local dev and the live site (decision 17). No Docker. Test accounts are kept apart from real ones by RLS. Because migrations run against the real journal, **dump the database before any migration that changes or removes existing data** (the free tier has no dashboard backups, so this is `supabase db dump`, wrapped as `npm run backup` in 7.4; migrations that only add things don't need it). Add a separate dev project if other people start using the app.

---

## Version 1 scope

**In:** sign in (Google or email), write and edit any day's entry from the default modules, autosave, see past entries, goals, streaks, a welcome screen and choosing your own sections, **usernames, connections and a mood feed**, delete account, privacy page, sign out.
**Out, for now:** user-made modules, sharing goals, encrypting journal content (decision 19), messaging, comments or likes, AI prompts, admin roles, export.

### Pages

| Page | Who can see it | What it does |
|---|---|---|
| `/` | Everyone | Short intro + "Sign in" button. Signed-in users go to `/today` |
| `/login` | Everyone | "Continue with Google", or email + password. Links to sign-up and "forgot password" |
| `/signup` | Everyone | Email + password sign-up; sends a confirmation email |
| `/forgot-password`, `/reset-password` | Everyone | Request a reset link; set a new password |
| `/auth/callback` | (not a page) | Google sends you back here; it creates the session cookie |
| `/auth/confirm` | (not a page) | Links in confirmation and reset emails land here |
| `/today` | Signed in | Redirects to `/day/<today in your time zone>` |
| `/day/[date]` | Signed in | One day's entry. Any past day or today is editable; future dates are refused. Autosaves |
| `/goals` | Signed in | This year's, quarter's and month's goals (collapsible), with statuses, optional due dates and a "How did it go?" review for each. Previous/next, and the next period open so you can plan ahead |
| `/history` | Signed in | Current streak and days written this month, and a month calendar with written days marked; each day opens `/day/[date]` |
| `/welcome` | Signed in, first time | Shown once after the first sign-in (Google has no sign-up form): your name and username (can skip), then the default sections or your own pick |
| `/settings/sections` | Signed in | "Customize your day": turn sections on or off and reorder them; linked from the bottom of the day page |
| `/friends` | Signed in | Today's moods from your friends, plus requests to accept and a box to connect by exact username. Asks you to pick a username on first visit |
| `/settings` | Signed in | Profile (name any time; username at most once every 30 days), your day's sections (links to `/settings/sections`), account (email, sign out). Later: mood sharing (*ask every time* or *always share*), time zone, **delete account** (type "delete" to confirm). In the header in place of Sign out |
| `/privacy` | Everyone | Privacy policy: what's stored, who can see it (you, your connections, the app), what's never sold |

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

**Email + password** goes through Supabase Auth too: sign up → confirmation email → `/auth/confirm` → session. Emails go through a dedicated Gmail account as Supabase's SMTP sender (from Phase 6.0); Supabase's built-in sender only reaches your own team, 2 emails an hour.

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
| `data` | The block's content as JSON, checked by that module's Zod schema. One block = one unit, so encrypting it later (see Privacy) needs no change to the shape |

**`user_settings`**

| Column | Meaning |
|---|---|
| `user_id` | Whose settings |
| `modules` | `text[]`: enabled modules, in order. Default = full template |
| `time_zone` | IANA name, e.g. `America/Los_Angeles`. Detected from the browser at sign-up |

**Time:** timestamps (`created_at`, `updated_at`) are stored in UTC. `entry_date` is a plain calendar date that is **never converted**: it's the day as the user lived it. "Today" = the current date in `user_settings.time_zone`.

- **One entry per user per day:** saving again updates it.
- **Row Level Security (RLS)** on every table: the database only returns your own rows. This works because queries run as the signed-in user, not with a secret key.
- **Write limits in the database** (migration 0002): entries only from the day you joined to today, at most 20 sections a day, at most 120 writes a minute per person. They're triggers, not app code, because anyone signed in can call Supabase's API directly and skip our server. The counters live in a `private` schema the API doesn't expose.

### Privacy

**Goal: only you can see your journal in the app, and nothing is ever sold.**

**What protects it now:**
- **Row Level Security** on every table: the database only returns your own rows, even to someone calling Supabase's API directly.
- **Supabase encrypts its disks**, and the app talks to it over HTTPS.
- **Two-factor login** on GitHub, Vercel, Supabase and Google Cloud, since those accounts can reach everything.
- **Write limits** in the database (see Data).
- **Never log entry content**, including in error messages: logs hold error codes only.
- **No ad or analytics SDKs, tracking pixels or third-party scripts** on journal pages: they can read what's on the page, and that's how most apps leak data. If usage stats are ever added, use ones that don't track individuals, and list them on `/privacy`.

**Honest limits:** the journal isn't encrypted by the app (decision 19), so someone with the database (a leaked dump, or access to the Supabase dashboard) could read it, and so could the operator. The promise is policy, backed by the code: no admin view of entries, never read, never sold. `/privacy` says so: *"Your journal is stored on our database provider's encrypted disks and only you can see it in the app. We can technically access the database, but we never read, share or sell what you write."*

**If encryption is added later** (EXECUTION "After v1"): server-side, AES-256-GCM, a server-only key, content only (decision 16): what you write is encrypted, while dates, which sections exist and moods stay readable, so the calendar, streak, limits and mood feed keep working. Add it before other people's journals are stored, or before advertising the app as encrypted.

### How a save works

**Autosave, one section at a time.** There's no save button.

```
type in a section → ~1s after typing stops (or on leaving the field / closing the tab)
→ Zod check for that module (browser, for quick feedback)
→ server action → check date + Zod again → upsert that one block (as you, so RLS applies)
→ section shows "Saved ✓"  (or "Couldn't save · retry")
```

- Each section shows its own status: *Saving…*, *Saved ✓* or *Couldn't save · retry*.
- The server checks the date: it must be a real date, and not after today in the user's time zone.
- Two tabs editing the same section: last save wins (fine for v1).

### Connections & mood

**Goal:** see how the people you know feel today, so you can reach out in real life. In the app they're called **friends** (`/friends`, "friend request", "Remove friend"); in the database the table stays `connections`. The feed shows **only** mood ("Marky feels sad today"), never journal content.

**Rules**
- **Both people must accept.** A request stays pending until the other person accepts. No followers.
- **Find people by exact username only.** No search, no suggestions, no public profiles.
- **Mood is a fixed list** (draft: happy, calm, grateful, tired, stressed, anxious, sad, angry), not free text. Nothing private can leak through it, and it needs no moderation.
- **You choose whether to share each day.** Setting: *ask every time* (default) or *always share*. Either way, you can unshare a single day.
- **Removing a connection is silent.** The other person isn't notified and loses access straight away.
- Connections see **only** moods you shared, never journal content. RLS enforces it. `/privacy` says this plainly.

**Tables** (`daily_moods` arrives in migration 0003 in Phase 3, private only; `profiles` in 0005, username changes in 0006, `connections` in 0007, sharing in 0008)

| Table | Columns | Who can read it (RLS) |
|---|---|---|
| `profiles` | `user_id`, `username` (unique, lowercase `a–z 0–9 _`, 3–20), `display_name` (1–40) | You, and your accepted connections. A friend request looks up one exact username inside a function, so nobody can list or search users |
| `connections` | `requester_id`, `addressee_id`, `status` (`pending` / `accepted`), `created_at`, `accepted_at`. One row per pair; can't connect to yourself | Only the two people in it. The requester creates it; only the addressee can accept; either can delete (decline, cancel, remove) |
| `daily_moods` | `user_id`, `mood_date`, `mood`, `shared`, `updated_at`. One per user per day | You; your accepted connections, only when `shared` is true |
| `user_settings` | + `mood_sharing` (`ask` / `always`, default `ask`), + `share_streak` (default on) | You. Friends get only your streak number, through `friend_streaks()`, if `share_streak` is on |

Mood lives in its own table, not in `entry_blocks`, so no rule ever opens the journal tables to anyone else.

**Feed:** a scrolling feed of mood posts, like a social feed, newest first: each shared mood is a post (one per friend per day; changing today's mood updates that post and moves it to the top). "😊 Sam feels happy 🔥 12 · Today · Dec 30"; older posts say "felt" ("Sunday · Dec 28"). The friend's current streak shows by their name. The last 7 days first, then "Show older" for 7 more. Hard moods (sad, stressed, anxious, angry) from today or yesterday add "Maybe check in on them?" (reach out in real life; no messaging). Only shared moods ever appear. Later: share goals the same way.

**Streaks between friends** (decision 22): on by default, as accountability; turn off in Settings. Friends see only the number, from 2 days up (no 🔥 0 or 1), worked out on the server by `friend_streaks()` with the same rule as History. They never see which days or sections.

---

### Later: making money (not in v1)

Not planned yet. What's allowed (decision 18):

- **Never sell journal content or moods, and never show ads targeted at them** (cravings, moods, anything you wrote). It would break the privacy promise, and mental-health data is the most tightly regulated kind (FTC actions against BetterHelp, GoodRx and Flo; Washington's My Health My Data Act; GDPR; California's opt-out).
- **Paid plans are the main model:** a subscription or one-time "Pro" (extra modules, insights, export, themes).
- **Sponsors are fine if everyone sees the same thing**, nothing about the user picks them, and they're labeled (e.g. a sponsored prompt pack, or a book recommendation beside its quote).
- **Book affiliate links are fine:** the quotes already credit a book, so a "Get the book" link with an affiliate tag fits. Same link for everyone, no personal data.
- **Any data sharing is opt-in only:** off by default, the app works the same without it, can be turned off any time, aggregate counts only (never what you wrote), never to advertisers. A required "agree to data sales" step is not allowed: for health data, consent only counts if you can say no.
- **Legal review before any of it.**

Paid plans, when they come:

- **A user's plan never goes in `user_settings`:** users can update their own settings row. Plans go in their own table (e.g. `subscriptions`) that users can read but only the server writes, from a payment webhook.
- **Limits live in one config** (e.g. `plans = { free: { maxModules: 5 }, pro: { … } }`), and **the server enforces them** in its actions. The page only shows them.
- **Gate modules and features in the server's actions.** If content is encrypted later, keep this server-side encryption, so limits inside a section stay enforceable.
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
| 6 | ~~How long the journal stays unlocked~~ | **No longer applies:** no passphrase or lock screen (decision 19) | |
| 7 | ~~Saving~~ | **Decided:** autosave per section, with a status on each | |
| 8 | ~~Deleting your account~~ | **Decided:** delete button in v1 (`/settings`); all rows cascade from `auth.users` | |
| 9 | ~~Privacy policy page~~ | **Decided:** `/privacy` before launch; says plainly what's stored, who can see it, and that nothing is sold | |
| 10 | ~~How people connect~~ | **Decided (2026-12-24):** both must accept; find by exact username only | |
| 11 | ~~Sharing mood~~ | **Decided (2026-12-24):** choose each day; setting for *ask every time* or *always share*; only mood is shared | |
| 12 | ~~Mood list~~ | **Decided (2026-12-24):** happy, calm, grateful, tired, stressed, anxious, sad, angry; checked by the database | |
| 13 | ~~Blocking~~ | **Decided (2026-12-30):** not in v1. Removing or declining is silent and the 20-a-day limit caps repeat requests; v1 is for friends who know each other. Add blocking before strangers can sign up | |
| 14 | ~~What counts as a completed day~~ | **Decided (2026-12-24):** you wrote anything at all, even just a mood. Stats: current streak and days written this month only (no priorities count) | |
| 15 | ~~Goals~~ | **Decided (2026-12-24):** yearly, quarterly and monthly; status + optional due date (no "why"); one `/goals` page, collapsed card on the day page; review any time on `/goals` and via a card at each period's end; built on `entries.period`. Linking a priority to a goal moved to after v1 | |
| 16 | ~~What to encrypt~~ | **Decided (2026-12-24):** content only. Every block's content is encrypted; dates, which sections exist, block sizes and moods stay readable, so the calendar, streak, write limits and the mood feed keep working on the server. Kept as the plan for when encryption is added (decision 19) | |
| 19 | ~~Encryption~~ | **Decided (2026-12-30): not in v1.** The MVP is the journal. RLS, Supabase's disk encryption and two-factor login already cover a single user; app-level encryption adds a key you can't lose, two migrations and a change to every query, for a fairly unlikely leak. Friends will use v1 too; they know you, and `/privacy` states the limits. **Add encryption before strangers can sign up** (sharing the app publicly). If added: server-side (not end-to-end), content only (decision 16). Plan in EXECUTION "After v1" | |
| 20 | ~~First sign-in~~ | **Decided (2026-12-30):** a welcome screen: name + username (skippable), then the default template or customize (sections on/off and order). No presets. Mood, quote and goals always show. Turning a section off hides it; nothing is deleted | |
| 21 | ~~Changing your username~~ | **Decided (2026-12-30):** at most once every 30 days, enforced by the database (0006); the first change has no wait, for typos. Name any time. Only in Settings, not on `/friends` | |
| 22 | ~~Friends see streaks~~ | **Decided (2026-12-30):** yes, on by default (accountability), shown from 2 days, off in Settings; only the number. Feed: a scrolling, newest-first feed of mood posts (one per friend per day, 7 days then "Show older"), labelled "Today · Dec 30" / "Yesterday · Dec 29" / "Sunday · Dec 28" (no time), streak by the name, a check-in nudge for hard moods from today or yesterday | |
| 23 | ~~Look and feel~~ | **Decided (2027-01-01):** a premium redesign in the "Bold calm" direction: Space Grotesk headings, Inter body, warm surfaces, one orange accent (#C2410C light / #FF7A4D dark, both pass 4.5:1), a bold streak card with a week strip, mood emoji kept. Phones: bottom tab bar with icons. Wide screens: a pinned top bar (logo, nav, theme switch). Today on wide screens: journal column plus a side column with the streak, this month's goals and a friends preview. **Light / Dark** (sun and moon): follows the device until you pick one, then saved per device (localStorage), applied before first paint. Mockups: the "KaizenLogs redesign directions" design canvas | |
| 17 | ~~Dev and prod databases~~ | **Decided (2026-12-28):** one Supabase project, since you're the only user. It's the real journal now. Dump before migrations that change existing data. **Add a separate dev project at launch (7.3)**, since friends will be using it and the check scripts shouldn't run beside their data | |
| 18 | ~~Making money~~ | **Decided (2026-12-28):** paid plans, plus sponsors everyone sees the same way. Never sell or target ads on journal content or moods; any data sharing opt-in and aggregate only (see Later: making money) | |

All decisions so far are made.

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
| 5 | ~~Encryption~~ | Skipped for v1 (decision 19); planned under After v1 | | |
| 6 | **Connections & mood** | `profiles`, `connections`, `daily_moods` + RLS, username, requests, mood picker with share choice, `/friends` feed | A connection sees your shared mood; a stranger, a pending request and an unshared day see nothing | RLS across users, security-definer functions, privacy by design |
| 7 | **Deploy** | `/settings` (delete account), polish (error pages, home-screen icon, empty states), `/privacy`, separate dev project, backups | Works on the live URL with Google and email sign-in; deleting a test account leaves no rows | Env vars per environment, OAuth redirect URLs for prod |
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
