import type { Metadata } from "next";
import Link from "next/link";
import { buttonStyles } from "@/components/ui/button-styles";
import { DEFAULT_MODULES, modules } from "@/features/entries/modules/registry";
import { DayPreview } from "@/features/landing/day-preview";
import { Icon, type IconName } from "@/features/navigation/icons";
import { Logo } from "@/features/navigation/logo";
import { ThemeSwitch } from "@/features/theme/theme-switch";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: "KaizenLogs: a modular journal for getting 1% better" },
  description:
    "A daily journal you build yourself. A few quiet minutes a day to clear your mind, build better habits and get 1% better every day.",
};

const PILLARS: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "today",
    title: "Clear your mind",
    text: "Get the day out of your head: set your priorities, note what you're grateful for, and reflect on what happened. A few quiet minutes is enough.",
  },
  {
    icon: "flame",
    title: "Build better habits",
    text: "Your streak grows every day you write, even just your mood. Small, steady days turn journaling into a habit that sticks.",
  },
  {
    icon: "goals",
    title: "Get 1% better",
    text: "Set goals for the month, quarter and year, then look back at how it went. Little improvements, noticed and repeated, add up.",
  },
];

// Public landing page: what KaizenLogs is, for anyone who opens
// kaizenlogs.com. Signed-in visitors are sent to /today by the proxy.
export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-background/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-12">
          <Logo href="/" />
          <nav aria-label="Account" className="flex items-center gap-2">
            {/* Small phones have no room; the page follows the device there. */}
            <div className="hidden min-[400px]:block">
              <ThemeSwitch compact />
            </div>
            <Link
              href="/login"
              className="hidden min-h-11 items-center px-3 text-sm font-semibold sm:inline-flex"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className={buttonStyles(
                "primary",
                "h-10 px-4 text-sm whitespace-nowrap",
              )}
            >
              Get started
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex flex-col">
        {/* Hero */}
        <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 pt-12 pb-16 sm:px-6 sm:pt-20 lg:grid-cols-[minmax(0,1fr)_24rem] lg:px-12 lg:pb-24">
          <div className="flex flex-col gap-6">
            <p className="text-xs font-semibold tracking-[0.12em] text-accent uppercase">
              A modular daily journal
            </p>
            <h1 className="text-5xl leading-[0.95] font-bold tracking-tight sm:text-7xl">
              Get 1% better every day.
            </h1>
            <p className="max-w-xl text-lg text-muted sm:text-xl">
              KaizenLogs is a journal you build yourself. Pick the sections that
              help you, spend a few quiet minutes a day, and watch small habits
              add up.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/signup"
                className={buttonStyles("primary", "w-full sm:w-auto")}
              >
                Start your journal, free
              </Link>
              <Link
                href="/login"
                className={buttonStyles("secondary", "w-full sm:w-auto")}
              >
                Sign in
              </Link>
            </div>
          </div>
          <DayPreview />
        </section>

        {/* The 1% idea */}
        <section
          aria-labelledby="kaizen-title"
          className="bg-accent text-accent-ink"
        >
          <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-14 sm:px-6 md:grid-cols-[auto_minmax(0,1fr)] md:items-center md:gap-14 lg:px-12">
            <p className="font-display text-7xl leading-none font-bold tracking-tight sm:text-8xl">
              37×
            </p>
            <div className="flex flex-col gap-3">
              <h2 id="kaizen-title" className="text-2xl font-bold sm:text-3xl">
                Small steps, big changes
              </h2>
              <p className="text-lg opacity-90">
                Kaizen is the Japanese idea of continuous improvement. Get just
                1% better each day and, over a year, it compounds to about 37
                times better. KaizenLogs helps you take that small step every
                day, and see it add up.
              </p>
              <p className="border-t border-accent-ink/25 pt-3 text-sm font-medium opacity-90">
                Inspired by books like{" "}
                <cite className="font-bold not-italic">Atomic Habits</cite>,{" "}
                <cite className="font-bold not-italic">
                  Chop Wood Carry Water
                </cite>{" "}
                and other books on small, steady growth.
              </p>
            </div>
          </div>
        </section>

        {/* Pillars */}
        <section
          aria-labelledby="why-title"
          className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:px-12"
        >
          <div className="flex max-w-2xl flex-col gap-3">
            <p className="text-xs font-semibold tracking-[0.12em] text-accent uppercase">
              Why journal
            </p>
            <h2 id="why-title" className="text-3xl font-bold sm:text-5xl">
              For your mind, your habits, your growth.
            </h2>
          </div>
          <ul className="grid gap-4 md:grid-cols-3">
            {PILLARS.map((pillar) => (
              <li
                key={pillar.title}
                className="flex flex-col gap-3 rounded-2xl bg-card p-6"
              >
                <span className="flex size-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <Icon name={pillar.icon} size={22} />
                </span>
                <h3 className="text-xl font-bold">{pillar.title}</h3>
                <p className="text-muted">{pillar.text}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Modular */}
        <section aria-labelledby="modular-title" className="bg-card">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-24 md:grid-cols-2 md:items-center lg:px-12">
            <div className="flex flex-col gap-4">
              <p className="text-xs font-semibold tracking-[0.12em] text-accent uppercase">
                Modular
              </p>
              <h2 id="modular-title" className="text-3xl font-bold sm:text-5xl">
                Your journal, your way.
              </h2>
              <p className="text-lg text-muted">
                Every day is made of sections. Keep the ones that help, turn off
                the rest, and put them in your order. Just want goals and
                priorities? That&apos;s a journal too.
              </p>
            </div>
            <ul className="flex flex-col gap-2">
              {DEFAULT_MODULES.map((type, i) => (
                <li
                  key={type}
                  className="flex items-center gap-3 rounded-xl border border-line bg-background px-4 py-3 font-medium"
                >
                  <span
                    aria-hidden="true"
                    className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-xs font-bold text-accent"
                  >
                    {i + 1}
                  </span>
                  {modules[type].label}
                </li>
              ))}
              <li className="flex items-center gap-3 rounded-xl border border-line bg-background px-4 py-3 font-medium">
                <span
                  aria-hidden="true"
                  className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-lg leading-none"
                >
                  😌
                </span>
                How are you feeling?
              </li>
            </ul>
          </div>
        </section>

        {/* Friends + privacy */}
        <section
          aria-labelledby="together-title"
          className="mx-auto grid w-full max-w-6xl gap-4 px-4 py-16 sm:px-6 sm:py-24 md:grid-cols-2 lg:px-12"
        >
          <div className="flex flex-col gap-3 rounded-2xl bg-card p-6 sm:p-8">
            <span className="flex size-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Icon name="friends" size={22} />
            </span>
            <h2 id="together-title" className="text-2xl font-bold sm:text-3xl">
              Better together
            </h2>
            <p className="text-muted">
              Add friends to share how you&apos;re feeling and your streaks, and
              check in on each other. A little accountability goes a long way.
            </p>
          </div>
          <div className="flex flex-col gap-3 rounded-2xl bg-card p-6 sm:p-8">
            <span className="flex size-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Icon name="lock" size={22} />
            </span>
            <h2 className="text-2xl font-bold sm:text-3xl">
              Your journal stays yours
            </h2>
            <p className="text-muted">
              Friends only see the moods you choose to share, never what you
              write. Nothing you write is ever sold or used for ads.{" "}
              <Link
                href="/privacy"
                className="font-semibold text-accent underline-offset-4 hover:underline"
              >
                How we handle your data
              </Link>
            </p>
          </div>
        </section>

        {/* Final call */}
        <section className="mx-auto flex w-full max-w-6xl flex-col items-center gap-6 px-4 pb-20 text-center sm:px-6 lg:px-12">
          <h2 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-6xl">
            Start today. Be 1% better tomorrow.
          </h2>
          <p className="text-lg text-muted">
            Free, and takes a minute to set up.
          </p>
          <Link
            href="/signup"
            className={buttonStyles("primary", "w-full sm:w-auto")}
          >
            Create your journal
          </Link>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-12">
          <p>KaizenLogs · A little better every day</p>
          <nav aria-label="Footer" className="flex gap-5">
            <Link href="/privacy" className="hover:text-foreground">
              Privacy
            </Link>
            <Link href="/login" className="hover:text-foreground">
              Sign in
            </Link>
            {CONTACT_EMAIL && (
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="hover:text-foreground"
              >
                Contact
              </a>
            )}
          </nav>
        </div>
      </footer>
    </div>
  );
}
