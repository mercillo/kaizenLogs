import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonStyles } from "@/components/ui/button-styles";
import { getUserId } from "@/features/auth/user";
import {
  formatMonth,
  isValidMonth,
  monthOf,
  shiftMonth,
  todayIn,
} from "@/features/entries/dates";
import { getWrittenDays } from "@/features/entries/queries";
import { currentStreak, monthProgress } from "@/features/history/stats";
import { MonthCalendar } from "@/features/history/components/month-calendar";
import { getMoodsBetween } from "@/features/moods/queries";
import { getMySettings } from "@/features/settings/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "History" };

export default function HistoryPage({ searchParams }: PageProps<"/history">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <Suspense
        fallback={<p className="text-foreground/70">Loading your history…</p>}
      >
        {searchParams.then(({ month }) => (
          <History month={typeof month === "string" ? month : undefined} />
        ))}
      </Suspense>
    </main>
  );
}

async function History({ month: requested }: { month?: string }) {
  const [userId, settings] = await Promise.all([getUserId(), getMySettings()]);
  if (!userId || !settings) {
    return <p className="text-foreground/70">Setting up your journal…</p>;
  }

  const today = todayIn(settings.timeZone);
  const firstMonth = monthOf(settings.startDate);
  const thisMonth = monthOf(today);
  const month = requested ?? thisMonth;
  if (!isValidMonth(month) || month < firstMonth || month > thisMonth) {
    return <CantOpenMonth />;
  }

  // Everything since your journal started: the streak can reach back past
  // this month, and any month you can open is inside this range.
  const supabase = await createClient();
  const [written, moods] = await Promise.all([
    getWrittenDays(supabase, settings.startDate, today),
    getMoodsBetween(supabase, userId, settings.startDate, today),
  ]);
  // A day counts when you wrote anything, even just your mood.
  const counted = new Set([...written, ...Object.keys(moods)]);
  const streak = currentStreak(counted, today);
  const progress = monthProgress(month, counted, settings.startDate, today);

  return (
    <>
      <header className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {formatMonth(month)}
        </h1>
        <MonthNav month={month} firstMonth={firstMonth} thisMonth={thisMonth} />
      </header>

      <Stats
        streak={streak}
        wroteToday={counted.has(today)}
        progress={progress}
        isThisMonth={month === thisMonth}
      />

      <MonthCalendar
        month={month}
        today={today}
        startDate={settings.startDate}
        written={counted}
        moods={moods}
      />

      {progress.done === 0 && (
        <p className="text-foreground/70">
          {month === thisMonth ? (
            <>
              Nothing written this month yet.{" "}
              <Link
                href="/today"
                className="font-medium underline underline-offset-4"
              >
                Start with today
              </Link>
              .
            </>
          ) : (
            "Nothing written this month."
          )}
        </p>
      )}
    </>
  );
}

function Stats({
  streak,
  wroteToday,
  progress,
  isThisMonth,
}: {
  streak: number;
  wroteToday: boolean;
  progress: { done: number; possible: number };
  isThisMonth: boolean;
}) {
  const hint =
    streak === 0
      ? "Write anything today to start one."
      : wroteToday
        ? "Keep it going tomorrow."
        : "Write anything today to keep it going.";
  return (
    <dl className="grid grid-cols-2 gap-3">
      <div className="flex flex-col gap-1 rounded-2xl border border-foreground/10 bg-foreground/[0.02] p-4">
        <dt className="text-sm text-foreground/60">Current streak</dt>
        <dd className="text-2xl font-semibold">
          {streak} {streak === 1 ? "day" : "days"}
        </dd>
        <dd className="text-xs text-foreground/60">{hint}</dd>
      </div>
      <div className="flex flex-col gap-1 rounded-2xl border border-foreground/10 bg-foreground/[0.02] p-4">
        <dt className="text-sm text-foreground/60">
          {isThisMonth ? "This month" : "That month"}
        </dt>
        <dd className="text-2xl font-semibold">
          {progress.done}/{progress.possible}
        </dd>
        <dd className="text-xs text-foreground/60">
          {isThisMonth ? "days so far" : "days written"}
        </dd>
      </div>
    </dl>
  );
}

function MonthNav({
  month,
  firstMonth,
  thisMonth,
}: {
  month: string;
  firstMonth: string;
  thisMonth: string;
}) {
  if (month === firstMonth && month === thisMonth) return null;
  const linkStyles = "text-sm font-medium underline underline-offset-4";
  const spacer = <span aria-hidden="true" className="w-28" />;
  return (
    <nav
      aria-label="Months"
      className="flex items-center justify-between gap-3"
    >
      {month > firstMonth ? (
        <Link
          href={`/history?month=${shiftMonth(month, -1)}`}
          className={linkStyles}
        >
          ← Previous month
        </Link>
      ) : (
        spacer
      )}
      {month < thisMonth ? (
        <Link
          href={`/history?month=${shiftMonth(month, 1)}`}
          className={linkStyles}
        >
          Next month →
        </Link>
      ) : (
        spacer
      )}
    </nav>
  );
}

function CantOpenMonth() {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">
        Can&apos;t open this month
      </h1>
      <p className="text-foreground/70">
        Your history goes from the month you joined up to this month.
      </p>
      <Link href="/history" className={buttonStyles("primary")}>
        Go to this month
      </Link>
    </div>
  );
}
