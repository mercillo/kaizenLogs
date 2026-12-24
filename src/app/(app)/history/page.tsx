import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonStyles } from "@/components/ui/button-styles";
import { getUserId } from "@/features/auth/user";
import {
  formatMonth,
  isValidMonth,
  monthDays,
  monthOf,
  shiftMonth,
  todayIn,
} from "@/features/entries/dates";
import { getWrittenDays } from "@/features/entries/queries";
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

  const days = monthDays(month);
  const from = days[0];
  const to = days.at(-1)!;
  const supabase = await createClient();
  const [written, moods] = await Promise.all([
    getWrittenDays(supabase, from, to),
    getMoodsBetween(supabase, from, to),
  ]);
  const isEmpty = written.size === 0 && Object.keys(moods).length === 0;

  return (
    <>
      <header className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {formatMonth(month)}
        </h1>
        <MonthNav month={month} firstMonth={firstMonth} thisMonth={thisMonth} />
      </header>

      <MonthCalendar
        month={month}
        today={today}
        startDate={settings.startDate}
        written={written}
        moods={moods}
      />

      {isEmpty && (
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
