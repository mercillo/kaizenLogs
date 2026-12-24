import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonStyles } from "@/components/ui/button-styles";
import { getUserId } from "@/features/auth/user";
import {
  formatEntryDate,
  isEditableDate,
  shiftDate,
  todayIn,
} from "@/features/entries/dates";
import { QuoteOfTheDay } from "@/features/entries/components/quote-of-the-day";
import { SectionEditor } from "@/features/entries/components/section-editor";
import { isModuleType, modules } from "@/features/entries/modules/registry";
import {
  getBlocksForDate,
  getBlocksForDates,
} from "@/features/entries/queries";
import {
  type LookBackDay,
  LookingBack,
} from "@/features/history/components/looking-back";
import { lookBackDates } from "@/features/history/looking-back";
import { MoodPicker } from "@/features/moods/components/mood-picker";
import { getMoodForDate } from "@/features/moods/queries";
import { getMySettings } from "@/features/settings/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Journal" };

export default function DayPage({ params }: PageProps<"/day/[date]">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      {/* The date and the user's data are only known per request. */}
      <Suspense
        fallback={<p className="text-foreground/70">Loading your day…</p>}
      >
        {params.then(({ date }) => (
          <Day date={date} />
        ))}
      </Suspense>
    </main>
  );
}

async function Day({ date }: { date: string }) {
  const [userId, settings] = await Promise.all([getUserId(), getMySettings()]);
  if (!userId || !settings) {
    return <p className="text-foreground/70">Setting up your journal…</p>;
  }

  const today = todayIn(settings.timeZone);
  if (!isEditableDate(date, settings)) {
    return <CantOpenDay />;
  }

  const supabase = await createClient();
  const earlier = lookBackDates(date);
  const [blocks, mood, earlierBlocks] = await Promise.all([
    getBlocksForDate(supabase, date),
    getMoodForDate(supabase, date),
    getBlocksForDates(
      supabase,
      earlier.map((day) => day.date),
      ["priority", "highlights"],
    ),
  ]);
  // getBlocksForDates already checked each section against its shape.
  const lookBack = earlier.map(
    (day) => ({ ...day, ...earlierBlocks[day.date] }) as LookBackDay,
  );
  // Your modules in your order. A retired module only shows on days that
  // already have it.
  const sections = settings.modules
    .filter(isModuleType)
    .filter((type) => !modules[type].retired || blocks[type] !== undefined);

  return (
    <>
      <header className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {date === today ? "Today" : formatEntryDate(date)}
        </h1>
        {date === today && (
          <p className="text-foreground/70">{formatEntryDate(date)}</p>
        )}
        <DayNav date={date} today={today} startDate={settings.startDate} />
      </header>

      <QuoteOfTheDay date={date} />

      <MoodPicker key={date} date={date} initial={mood} />

      {sections.map((type) => (
        <SectionEditor
          key={`${date}-${type}`}
          date={date}
          type={type}
          initial={blocks[type]}
        />
      ))}

      <LookingBack days={lookBack} />
    </>
  );
}

function DayNav({
  date,
  today,
  startDate,
}: {
  date: string;
  today: string;
  startDate: string;
}) {
  // Your first day is today: nowhere to go yet.
  if (date <= startDate && date >= today) return null;

  const linkStyles = "text-sm font-medium underline underline-offset-4";
  // Keeps the links in place when one is hidden.
  const spacer = <span aria-hidden="true" className="w-24" />;
  return (
    <nav aria-label="Days" className="flex items-center justify-between gap-3">
      {date > startDate ? (
        <Link href={`/day/${shiftDate(date, -1)}`} className={linkStyles}>
          ← Previous day
        </Link>
      ) : (
        spacer
      )}
      {date !== today && (
        <Link href="/today" className={linkStyles}>
          Today
        </Link>
      )}
      {date < today ? (
        <Link href={`/day/${shiftDate(date, 1)}`} className={linkStyles}>
          Next day →
        </Link>
      ) : (
        spacer
      )}
    </nav>
  );
}

function CantOpenDay() {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">
        Can&apos;t open this day
      </h1>
      <p className="text-foreground/70">
        You can write on any day from when you joined up to today. This one is
        before that, in the future, or isn&apos;t a real date.
      </p>
      <Link href="/today" className={buttonStyles("primary")}>
        Go to today
      </Link>
    </div>
  );
}
