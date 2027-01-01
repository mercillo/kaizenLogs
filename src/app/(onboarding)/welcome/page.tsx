import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { buttonStyles } from "@/components/ui/button-styles";
import { Card, CardHeader } from "@/components/ui/card";
import { DEFAULT_MODULES, modules } from "@/features/entries/modules/registry";
import { Icon } from "@/features/navigation/icons";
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
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10 lg:gap-8 lg:px-12">
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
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
  return <PageHeader eyebrow={`Step ${step} of 2`} title={title} />;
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
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-start lg:gap-8">
        <div className="flex flex-col gap-4">
          <p className="text-lg text-muted">
            A few quiet minutes a day to clear your mind, build better habits
            and get a little better every day. First, how friends will know you.
          </p>
          <ul className="flex flex-col gap-3 text-sm">
            {[
              "Friends add you by your exact username. Nobody can search for you.",
              "They see only your name, the moods you choose to share, and your streak 🔥. Never your journal.",
              "You can turn streak sharing off any time in Settings.",
            ].map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <Icon
                  name="check"
                  size={18}
                  strokeWidth={2.5}
                  className="mt-px shrink-0 text-accent"
                />
                {point}
              </li>
            ))}
          </ul>
        </div>
        <Card aria-labelledby="welcome-profile">
          <CardHeader>
            <h2 id="welcome-profile" className="text-xl font-bold">
              Your name and username
            </h2>
          </CardHeader>
          <ProfileForm
            initial={{
              displayName: name?.trim().slice(0, 40) ?? "",
              username: suggestUsername(name, email),
            }}
            submitLabel="Continue"
            next="/welcome?step=journal"
          />
        </Card>
      </div>
      <Link
        href="/welcome?step=journal"
        className="self-start text-sm font-semibold text-accent underline-offset-4 hover:underline"
      >
        Skip for now
      </Link>
    </>
  );
}

function JournalStep() {
  return (
    <>
      <PageHeader
        eyebrow="Step 2 of 2"
        title="How do you want to journal?"
        description="Pick a starting point. You can change it any time in Settings."
      />
      <div className="grid gap-4 md:grid-cols-2 lg:gap-6">
        <Card aria-labelledby="welcome-default" className="h-full">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold tracking-[0.12em] text-accent uppercase">
              Recommended
            </span>
            <h2 id="welcome-default" className="text-xl font-bold">
              The default
            </h2>
            <p className="text-sm text-muted">
              Every section, ready to go. Skip any of them on a busy day.
            </p>
          </div>
          <ol className="flex flex-col gap-2">
            {DEFAULT_MODULES.map((type, i) => (
              <li
                key={type}
                className="flex items-center gap-3 rounded-xl border border-line bg-field px-3 py-2.5 text-sm font-medium"
              >
                <span
                  aria-hidden="true"
                  className="flex size-6 shrink-0 items-center justify-center rounded-md bg-accent-soft text-xs font-bold text-accent"
                >
                  {i + 1}
                </span>
                {modules[type].label}
              </li>
            ))}
          </ol>
          <div className="mt-auto pt-2">
            <UseDefaultTemplate />
          </div>
        </Card>

        <Card aria-labelledby="welcome-customize" className="h-full">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold tracking-[0.12em] text-muted uppercase">
              Your way
            </span>
            <h2 id="welcome-customize" className="text-xl font-bold">
              Customize
            </h2>
            <p className="text-sm text-muted">
              Pick only the sections you want, in your own order.
            </p>
          </div>
          <ul className="flex flex-col gap-2 text-sm">
            {[
              "Just priorities and goals, for focus",
              "Gratitude and highlights, for a calmer mind",
              "A quick reflection to end the day",
            ].map((idea) => (
              <li key={idea} className="flex items-start gap-2.5">
                <Icon
                  name="check"
                  size={18}
                  strokeWidth={2.5}
                  className="mt-px shrink-0 text-accent"
                />
                {idea}
              </li>
            ))}
          </ul>
          <Link
            href="/welcome?step=customize"
            className={buttonStyles("secondary", "mt-auto w-full")}
          >
            Choose my sections →
          </Link>
        </Card>
      </div>
    </>
  );
}

function CustomizeStep() {
  return (
    <>
      <StepHeading step={2} title="Choose your sections" />
      <Card aria-label="Your sections" className="w-full max-w-3xl">
        <CustomizeOnWelcome />
      </Card>
      <Link
        href="/welcome?step=journal"
        className="self-start text-sm font-semibold text-accent underline-offset-4 hover:underline"
      >
        ← Back
      </Link>
    </>
  );
}
