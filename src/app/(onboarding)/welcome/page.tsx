import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { DEFAULT_MODULES, modules } from "@/features/entries/modules/registry";
import { ProfileForm } from "@/features/profiles/components/profile-form";
import { getMyProfile } from "@/features/profiles/queries";
import { suggestUsername } from "@/features/profiles/suggest";
import {
  CustomizeOnWelcome,
  UseDefaultTemplate,
} from "@/features/settings/components/welcome-sections";
import { getMySettings } from "@/features/settings/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Welcome" };

// Shown once, after your first sign-in (Google has no sign-up form, so this
// is where a new account is set up):
//   1. your name and username (can skip)   ?step=  (none)
//   2. the default sections, or …           ?step=journal
//   3. … pick and order them yourself       ?step=customize
// Finishing creates your settings; after that this page sends you to today.
export default function WelcomePage({ searchParams }: PageProps<"/welcome">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <Suspense fallback={<p className="text-foreground/70">Loading…</p>}>
        {searchParams.then(({ step }) => (
          <Welcome step={typeof step === "string" ? step : undefined} />
        ))}
      </Suspense>
    </main>
  );
}

async function Welcome({ step }: { step?: string }) {
  const [settings, profile] = await Promise.all([
    getMySettings(),
    getMyProfile(),
  ]);
  if (settings) redirect("/today");

  if (step === "customize") return <CustomizeStep />;
  if (step === "journal" || profile) return <JournalStep />;
  return <ProfileStep />;
}

function StepHeading({ step, title }: { step: number; title: string }) {
  return (
    <header className="flex flex-col gap-1">
      <p className="text-sm text-foreground/60">Step {step} of 2</p>
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
        {title}
      </h1>
    </header>
  );
}

async function ProfileStep() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const meta = (data?.claims.user_metadata ?? {}) as Record<string, unknown>;
  const name =
    typeof meta.full_name === "string"
      ? meta.full_name
      : typeof meta.name === "string"
        ? meta.name
        : undefined;
  const email =
    typeof data?.claims.email === "string" ? data.claims.email : undefined;

  return (
    <>
      <StepHeading step={1} title="Welcome to KaizenLogs" />
      <Card aria-labelledby="welcome-profile">
        <CardHeader>
          <h2 id="welcome-profile" className="text-lg font-semibold">
            Your name and username
          </h2>
        </CardHeader>
        <p className="text-sm text-foreground/70">
          Friends add you by your exact username, and see only your name and the
          moods you choose to share, never your journal. They also see your
          streak 🔥, to keep each other going; you can turn that off any time in
          Settings. Nobody can search for you.
        </p>
        <ProfileForm
          initial={{
            displayName: name?.trim().slice(0, 40) ?? "",
            username: suggestUsername(name, email),
          }}
          submitLabel="Continue"
          next="/welcome?step=journal"
        />
      </Card>
      <Link
        href="/welcome?step=journal"
        className="self-start text-sm font-medium underline underline-offset-4"
      >
        Skip for now
      </Link>
    </>
  );
}

function JournalStep() {
  return (
    <>
      <StepHeading step={2} title="How do you want to journal?" />
      <Card aria-labelledby="welcome-default">
        <CardHeader>
          <h2 id="welcome-default" className="text-lg font-semibold">
            The default
          </h2>
        </CardHeader>
        <ul className="flex flex-col gap-1 text-sm text-foreground/80">
          {DEFAULT_MODULES.map((type) => (
            <li key={type}>{modules[type].label}</li>
          ))}
        </ul>
        <UseDefaultTemplate />
      </Card>
      <Card aria-labelledby="welcome-customize">
        <CardHeader>
          <h2 id="welcome-customize" className="text-lg font-semibold">
            Customize
          </h2>
        </CardHeader>
        <p className="text-sm text-foreground/70">
          Pick only the sections you want, in your own order. You can change
          this any time.
        </p>
        <Link
          href="/welcome?step=customize"
          className="self-start text-sm font-medium underline underline-offset-4"
        >
          Choose my sections →
        </Link>
      </Card>
    </>
  );
}

function CustomizeStep() {
  return (
    <>
      <StepHeading step={2} title="Choose your sections" />
      <Card aria-label="Your sections">
        <CustomizeOnWelcome />
      </Card>
      <Link
        href="/welcome?step=journal"
        className="self-start text-sm font-medium underline underline-offset-4"
      >
        ← Back
      </Link>
    </>
  );
}
