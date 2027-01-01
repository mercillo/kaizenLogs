import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonStyles } from "@/components/ui/button-styles";
import { PageHeader, pillLinkStyles } from "@/components/ui/page-header";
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
import { Icon } from "@/features/navigation/icons";
import { getMoodsBetween } from "@/features/moods/queries";
import { getMySettings } from "@/features/settings/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "History" };

export default function HistoryPage({ searchParams }: PageProps<"/history">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <Suspense fallback={<p className="text-muted">Loading your history…</p>}>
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
    return <p className="text-muted">Setting up your journal…</p>;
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
      <PageHeader eyebrow="History" title={formatMonth(month)}>
        <MonthNav month={month} firstMonth={firstMonth} thisMonth={thisMonth} />
      </PageHeader>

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
        <p className="text-muted">
          {month === thisMonth ? (
            <>
              Nothing written this month yet.{" "}
              <Link
                href="/today"
                className="font-semibold text-accent underline-offset-4 hover:underline"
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
      <div className="flex flex-col gap-1 rounded-2xl bg-accent p-4 text-accent-ink sm:p-5">
        <dt className="flex items-center gap-1.5 text-sm font-semibold">
          <Icon name="flame" size={16} />
          Current streak
        </dt>
        <dd className="font-display text-3xl font-bold sm:text-4xl">
          {streak} {streak === 1 ? "day" : "days"}
        </dd>
        <dd className="text-xs opacity-85">{hint}</dd>
      </div>
      <div className="flex flex-col gap-1 rounded-2xl bg-card p-4 sm:p-5">
        <dt className="text-sm font-semibold text-muted">
          {isThisMonth ? "This month" : "That month"}
        </dt>
        <dd className="font-display text-3xl font-bold sm:text-4xl">
          {progress.done}/{progress.possible}
        </dd>
        <dd className="text-xs text-muted">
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
  return (
    <nav aria-label="Months" className="flex flex-wrap items-center gap-2">
      {month > firstMonth && (
        <Link
          href={`/history?month=${shiftMonth(month, -1)}`}
          className={pillLinkStyles}
        >
          ← Previous month
        </Link>
      )}
      {month < thisMonth && (
        <Link
          href={`/history?month=${shiftMonth(month, 1)}`}
          className={pillLinkStyles}
        >
          Next month →
        </Link>
      )}
    </nav>
  );
}

function CantOpenMonth() {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-3xl font-bold tracking-tight">
        Can&apos;t open this month
      </h1>
      <p className="text-muted">
        Your history goes from the month you joined up to this month.
      </p>
      <Link href="/history" className={buttonStyles("primary")}>
        Go to this month
      </Link>
    </div>
  );
}
