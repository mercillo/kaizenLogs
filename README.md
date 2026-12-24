# KaizenLogs

A small daily journal for gratitude and reflection, designed for phones first. Connect with people you know to see how they feel each day, so you can reach out in real life. Only your mood is shared, never your journal.

**Status:** in progress. Sign-in with Google or email, including password reset, works. The journal comes next. See the [plan](docs/PLAN.md) and [build steps](docs/EXECUTION.md).

**Live site:** https://kaizen-logs.vercel.app

## Stack

- **Next.js 16** (App Router) and **TypeScript**
- **Supabase** for Postgres and authentication
- **Tailwind CSS**
- **Zod** for validation, **Vitest** for tests
- **GitHub Actions** runs lint, tests and build; **Vercel** deploys `main`

## Project structure

Code is organized by feature, and `app/` holds only routes.

```
src/
  app/            Routes: (auth) for signed-out pages, (app) for signed-in pages
  features/
    auth/         Sign-in, sign-out, session checks
    entries/      Journal entries and the sections of a day
    settings/     Time zone and other preferences
  components/ui/  Shared UI, such as Button
  lib/supabase/   Shared Supabase client
  proxy.ts        Refreshes the session and guards routes
docs/             Plan and step-by-step build order
```

## Run it locally

You need Node.js and a Supabase project with Google sign-in enabled.

1. Run `npm install`.
2. Create `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://<your-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```
3. Run `npm run dev` and open http://localhost:3000.

| Command | What it does |
|---|---|
| `npm test` | Unit tests |
| `npm run lint` | ESLint |
| `npm run build` | Production build |
