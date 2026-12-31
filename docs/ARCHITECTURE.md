# Architecture and trade-offs

How KaizenLogs is built, and why. Each section covers what was chosen, what else was considered, and what the choice costs. The detailed plan is in [PLAN.md](PLAN.md); the build steps are in [EXECUTION.md](EXECUTION.md).

## Overview

```
Browser ──► Next.js on Vercel ──────────────► Supabase (Postgres + Auth)
            server components load pages       RLS on every table
            server actions save sections       write limits as triggers
```

- Pages are rendered on the server. The browser only runs the editors and autosave.
- The server talks to the database **as the signed-in user**, so the database's own rules decide what each request can see.
- Journal content isn't encrypted by the app in v1, on purpose (see below).

## Stack: Next.js App Router, Supabase, Vercel

- **Chosen:** server components for loading data, server actions for saving, Supabase for Postgres and login, Vercel for hosting.
- **Considered:** a separate API server, or a browser-only app that talks to Supabase directly.
- **Why:** one codebase in one language, with no API layer to keep in sync with the pages. Supabase provides real Postgres, authentication and Row Level Security without running a server.
- **Cost:** tied to Next.js conventions, which change between major versions. Supabase lock-in is mild because it's standard Postgres.

## Security lives in the database

- **Chosen:** Row Level Security on every table. Queries run as the user, not with an admin key; the service-role key is used only to delete an account. Write limits are Postgres triggers: entries only from the day you joined to today, at most 20 sections a day, at most 120 writes a minute.
- **Considered:** checking ownership and limits in server code only.
- **Why:** any signed-in user can call Supabase's API directly with their own session and skip the app's server. Only rules inside the database can't be bypassed, and an app bug can't leak another user's rows.
- **Cost:** some logic lives in SQL as well as TypeScript, so it's tested with scripts against a real database (`npm run rls-check`, `npm run limits-check`) as well as unit tests.

## Data model: entries and blocks

- **Chosen:** `entries`, one per user per day (or month, quarter or year), and `entry_blocks`, one per section, holding JSON validated by Zod.
- **Considered:** one JSON document per day, or a table per section type.
- **Why:** saving one section writes one small row, so autosave is cheap and sections never overwrite each other. New section types need no migration. Which sections exist is readable without opening them, which powers the calendar and streaks and made encryption easy to add later.
- **Cost:** the database doesn't enforce the content's shape; code does. Every schema must keep reading older data.

**Sections are "kinds" in a registry.** A few reusable kinds (`checklist`, `list`, `text`, `prompted`, `goals`) each define a schema, an empty value and an editor. The day's sections are a list in a registry, so adding one is a single line. Sections are retired, never deleted, so old entries stay readable.

**Empty means delete.** Saving an emptied section removes its block, so "this day was written" is just "a block exists". The cost: clearing a section can't be undone.

**Goals reuse the same tables.** A month, quarter or year is an entry with `period` set, so autosave, limits, and RLS cover goals with no extra code. The cost: every day query filters by period.

## Autosave per section

- **Chosen:** each section saves about a second after typing stops, one request at a time with the newest winning, and saves immediately when leaving the page.
- **Considered:** a save button, saving the whole page, or detecting conflicts between tabs.
- **Why:** nothing to forget, and a failed save affects one section, which shows its own retry.
- **Cost:** two tabs editing the same section: the last save wins.

## Dates are the day you lived

- **Chosen:** `entry_date` is a plain calendar date, never converted; "today" comes from the user's saved time zone.
- **Considered:** UTC timestamps.
- **Why:** converting would move a late-night entry to the wrong day after travel.
- **Cost:** the database's own date checks run in UTC, so they allow a day of slack on each side.

## Encryption: deliberately not in v1

- **Chosen:** no app-level encryption for the MVP. Content is protected by Row Level Security, Supabase's disk encryption, HTTPS and two-factor login on every service.
- **Considered:** server-side encryption (AES-256-GCM with a server-only key), and end-to-end encryption (a passphrase, with the key only in the browser).
- **Why:** with one user, app-level encryption guards against a fairly unlikely leak (a database dump or dashboard access) while adding a key that can never be lost, two migrations and a change to every query. End-to-end adds more: a lost passphrase loses the journal, and every page would decrypt in the browser.
- **Cost:** someone with the database, or the operator, could read entries. The privacy page says so; the code never logs content and has no admin view of entries.
- **When to add it:** before strangers can sign up, or before calling the app encrypted. Friends who know the operator use v1, with the limits stated on the privacy page. The data model is ready: each section is one JSON block, which is exactly the unit to encrypt, and the migration would follow the same expand-then-contract pattern. Planned design: server-side, content only, so dates, which sections exist and moods stay readable for the calendar, streaks and mood feed.

## Migrations: expand, then contract

The local app and the live site share one database. A migration that removes something the live code still uses breaks the live site, so every change is split: add the new columns first, ship the code that uses them, and remove the old ones in a later migration. Migration 0004 (months, quarters and years) is the example of what happens otherwise: it changed a unique rule the live code relied on, and saving broke on the live site until the new code shipped.

## Stats are computed on read

The streak and "days written this month" are worked out from dates on each load: a day counts if any section or a mood exists. No counters are stored, so nothing can drift out of sync. A year is about 365 rows; caching can come later if needed.

## Content in code

Reflection prompts and quotes are static lists in the repo, picked by date with a step that's coprime with the list length, so every item appears before any repeats. They're free, instant and testable. Every quote is credited and its wording checked against a source.

## Social: mood only

Connections require both people to accept, people are found by exact username only, and the feed shows moods, never journal content. Moods are a fixed list of eight words, so nothing private can leak through them and there's nothing to moderate. Moods are not encrypted, because connections need to read them.

## Privacy and money

Journal content and moods are never sold or used to target ads. Mental-health data is among the most regulated kinds, and consent can't be required as a condition of using the app. Money would come from paid plans, sponsors that everyone sees the same way, and book affiliate links. There are no ad or analytics SDKs and no third-party scripts on journal pages.

## Code layout and testing

- Code is grouped by feature (`src/features/<feature>/`), each holding its queries, actions, components and tests; `src/app/` holds only routes.
- Pure logic (dates, streaks, autosave) is plain functions with Vitest tests.
- Database rules are tested by scripts that sign in as two test accounts and try to break them.
- Each build step is checked in a real browser with Playwright.
