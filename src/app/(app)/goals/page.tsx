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
import { getPeriodBlocks } from "@/features/entries/queries";
import { PeriodCard } from "@/features/goals/components/period-card";
import {
  GOAL_PERIODS,
  periodLabel,
  periodRange,
  periodStart,
} from "@/features/goals/periods";
import { goalMonths } from "@/features/goals/validate";
import { getMySettings } from "@/features/settings/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Goals" };

export default function GoalsPage({ searchParams }: PageProps<"/goals">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <Suspense fallback={<p className="text-muted">Loading your goals…</p>}>
        {searchParams.then(({ month }) => (
          <Goals month={typeof month === "string" ? month : undefined} />
        ))}
      </Suspense>
    </main>
  );
}

// The year, quarter and month containing `month` (default: this month).
async function Goals({ month: requested }: { month?: string }) {
  const [userId, settings] = await Promise.all([getUserId(), getMySettings()]);
  if (!userId || !settings) {
    return <p className="text-muted">Setting up your journal…</p>;
  }

  const today = todayIn(settings.timeZone);
  const { first, last } = goalMonths(settings);
  const month = requested ?? monthOf(today);
  if (!isValidMonth(month) || month < first || month > last) {
    return <CantOpenGoals />;
  }

  const periods = GOAL_PERIODS.map((period) => ({
    period,
    start: periodStart(period, `${month}-01`),
  }));
  const blocks = await getPeriodBlocks(
    await createClient(),
    periods.map(({ period, start }) => ({ period, date: start })),
  );

  return (
    <>
      <PageHeader eyebrow="Goals" title={formatMonth(month)}>
        <MonthNav month={month} first={first} last={last} />
      </PageHeader>
      <p className="-mt-2 text-muted">This month, its quarter and its year.</p>

      {periods.map(({ period, start }) => {
        const saved = blocks[`${period}:${start}`] ?? {};
        return (
          <PeriodCard
            key={`${period}:${start}`}
            period={period}
            start={start}
            title={periodLabel(period, start)}
            subtitle={periodRange(period, start)}
            today={today}
            goals={saved.goals}
            review={saved.review}
          />
        );
      })}
    </>
  );
}

function MonthNav({
  month,
  first,
  last,
}: {
  month: string;
  first: string;
  last: string;
}) {
  const previous = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);
  if (month <= first && month >= last) return null;
  return (
    <nav aria-label="Months" className="flex flex-wrap items-center gap-2">
      {month > first && (
        <Link href={`/goals?month=${previous}`} className={pillLinkStyles}>
          ← {formatMonth(previous)}
        </Link>
      )}
      {month < last && (
        <Link href={`/goals?month=${next}`} className={pillLinkStyles}>
          {formatMonth(next)} →
        </Link>
      )}
    </nav>
  );
}

function CantOpenGoals() {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-3xl font-bold tracking-tight">
        Can&apos;t open these goals
      </h1>
      <p className="text-muted">
        You can set goals from the month you joined up to next month.
      </p>
      <Link href="/goals" className={buttonStyles("primary")}>
        Go to this month&apos;s goals
      </Link>
    </div>
  );
}
