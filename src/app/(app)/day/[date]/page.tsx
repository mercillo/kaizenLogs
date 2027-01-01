import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonStyles } from "@/components/ui/button-styles";
import { PageHeader, pillLinkStyles } from "@/components/ui/page-header";
import { getUserId } from "@/features/auth/user";
import { isEditableDate, shiftDate, todayIn } from "@/features/entries/dates";
import { QuoteOfTheDay } from "@/features/entries/components/quote-of-the-day";
import { SectionEditor } from "@/features/entries/components/section-editor";
import { isModuleType, modules } from "@/features/entries/modules/registry";
import {
  getBlocksForDate,
  getBlocksForDates,
  getPeriodBlocks,
  getWrittenDays,
} from "@/features/entries/queries";
import { FriendsPreview } from "@/features/friends/components/friends-preview";
import {
  getFriendFeed,
  getFriendsOverview,
  getFriendStreaks,
} from "@/features/friends/queries";
import { GoalsSummary } from "@/features/goals/components/goals-summary";
import { ReviewCard } from "@/features/goals/components/review-card";
import {
  type GoalPeriod,
  GOAL_PERIODS,
  periodLabel,
  periodStart,
  reviewsDue,
  shiftPeriod,
} from "@/features/goals/periods";
import { periodSections } from "@/features/goals/registry";
import { isEditablePeriod } from "@/features/goals/validate";
import {
  type LookBackDay,
  LookingBack,
} from "@/features/history/components/looking-back";
import { StreakCard } from "@/features/history/components/streak-card";
import { lookBackDates } from "@/features/history/looking-back";
import { currentStreak, lastSevenDays } from "@/features/history/stats";
import { MoodPicker } from "@/features/moods/components/mood-picker";
import { getMoodForDate, getMoodsBetween } from "@/features/moods/queries";
import { getMySettings } from "@/features/settings/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Journal" };

export default function DayPage({ params }: PageProps<"/day/[date]">) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10 lg:px-12">
      {/* The date and the user's data are only known per request. */}
      <Suspense fallback={<p className="text-muted">Loading your day…</p>}>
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
    return <p className="text-muted">Setting up your journal…</p>;
  }

  const today = todayIn(settings.timeZone);
  if (!isEditableDate(date, settings)) {
    return <CantOpenDay />;
  }

  const supabase = await createClient();
  const earlier = lookBackDates(date);
  // This day's year, quarter and month (for "Your goals"), and any that are
  // due a review (for the review cards).
  const goalPeriods = GOAL_PERIODS.map((period) => ({
    period,
    start: periodStart(period, date),
  }));
  const reviews = reviewsDue(date).filter(({ period, start }) =>
    isEditablePeriod(period, start, settings),
  );
  const [
    blocks,
    mood,
    earlierBlocks,
    periodBlocks,
    written,
    moods,
    { friends },
    friendStreaks,
  ] = await Promise.all([
    getBlocksForDate(supabase, date),
    getMoodForDate(supabase, userId, date),
    getBlocksForDates(
      supabase,
      earlier.map((day) => day.date),
      ["priority", "highlights"],
    ),
    getPeriodBlocks(
      supabase,
      [...goalPeriods, ...reviews].map(({ period, start }) => ({
        period,
        date: start,
      })),
    ),
    // For the streak: every day since your journal started.
    getWrittenDays(supabase, settings.startDate, today),
    getMoodsBetween(supabase, userId, settings.startDate, today),
    getFriendsOverview(supabase, userId),
    getFriendStreaks(supabase),
  ]);
  // A day counts when you wrote anything, even just your mood.
  const counted = new Set([...written, ...Object.keys(moods)]);
  const streak = currentStreak(counted, today);
  const strip = lastSevenDays(counted, today);
  // Friends preview: the latest few moods shared today or yesterday.
  const feed = await getFriendFeed(
    supabase,
    friends.map((f) => f.person),
    shiftDate(today, -1),
  );
  const preview = (id: string) => (
    <FriendsPreview
      id={id}
      hasFriends={friends.length > 0}
      posts={feed.posts.slice(0, 3)}
      streaks={friendStreaks}
      today={today}
    />
  );
  const goalsSummary = (id: string) => (
    <GoalsSummary
      id={id}
      date={date}
      today={today}
      periods={goalPeriods.map(({ period, start }) => ({
        period,
        start,
        goals: periodSections[period].goals.read(savedFor(period, start).goals),
      }))}
    />
  );
  const savedFor = (period: string, start: string) =>
    periodBlocks[`${period}:${start}`] ?? {};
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
      <PageHeader
        eyebrow={`${weekdayOf(date)}${date === today ? " · Today" : ""}`}
        title={monthDayOf(date, today)}
      >
        <DayNav date={date} today={today} startDate={settings.startDate} />
      </PageHeader>

      {/* Phones: one column. Wide screens: the journal, plus a side column
          with the streak, goals and friends (shown twice, one per layout). */}
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-6">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="lg:hidden">
            <StreakCard streak={streak} days={strip} id="streak-phone" />
          </div>

          <QuoteOfTheDay date={date} />

          <MoodPicker
            key={date}
            date={date}
            initial={mood}
            sharing={settings.moodSharing}
          />

          <ReviewCard
            key={`review-${date}`}
            today={today}
            ended={reviews.some(
              ({ period, start }) => start < periodStart(period, date),
            )}
            // Shortest first: the month, then the quarter, then the year.
            reviews={[...reviews].reverse().map(({ period, start }) => {
              const next = shiftPeriod(period, start, 1);
              return {
                period,
                start,
                label: periodLabel(period, start),
                tab: reviewTabLabel(period, start),
                goals: savedFor(period, start).goals,
                review: savedFor(period, start).review,
                next: {
                  href: `/goals?month=${next.slice(0, 7)}`,
                  label: `Set ${periodLabel(period, next)}'s goals`,
                },
              };
            })}
          />

          <div className="lg:hidden">{goalsSummary("your-goals-phone")}</div>

          {sections.map((type) => (
            <SectionEditor
              key={`${date}-${type}`}
              date={date}
              type={type}
              initial={blocks[type]}
            />
          ))}

          <div className="lg:hidden">{preview("friends-preview-phone")}</div>

          <LookingBack days={lookBack} />

          <Link
            href="/settings/sections"
            className="self-center py-2 text-sm text-muted underline underline-offset-4"
          >
            Customize your day
          </Link>
        </div>

        <aside
          aria-label="Your progress"
          className="sticky top-20 hidden flex-col gap-4 lg:flex"
        >
          <StreakCard streak={streak} days={strip} id="streak-side" />
          {goalsSummary("your-goals-side")}
          {preview("friends-preview-side")}
        </aside>
      </div>
    </>
  );
}

// A review tab's short name: "December", "Q4", "2026".
function reviewTabLabel(period: GoalPeriod, start: string) {
  if (period === "month") {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "UTC",
      month: "long",
    }).format(new Date(`${start}T12:00:00Z`));
  }
  return periodLabel(period, start).split(" ")[0];
}

// "2026-12-31" -> "Thursday"
function weekdayOf(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
  }).format(new Date(`${date}T12:00:00Z`));
}

// "December 31", with the year when it isn't this year: "December 31, 2025".
function monthDayOf(date: string, today: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "long",
    day: "numeric",
    ...(date.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }),
  }).format(new Date(`${date}T12:00:00Z`));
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

  const linkStyles = pillLinkStyles;
  return (
    <nav aria-label="Days" className="flex flex-wrap items-center gap-2">
      {date > startDate ? (
        <Link href={`/day/${shiftDate(date, -1)}`} className={linkStyles}>
          ← Previous day
        </Link>
      ) : null}
      {date !== today && (
        <Link href="/today" className={linkStyles}>
          Today
        </Link>
      )}
      {date < today ? (
        <Link href={`/day/${shiftDate(date, 1)}`} className={linkStyles}>
          Next day →
        </Link>
      ) : null}
    </nav>
  );
}

function CantOpenDay() {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-3xl font-bold tracking-tight">
        Can&apos;t open this day
      </h1>
      <p className="text-muted">
        You can write on any day from when you joined up to today. This one is
        before that, in the future, or isn&apos;t a real date.
      </p>
      <Link href="/today" className={buttonStyles("primary")}>
        Go to today
      </Link>
    </div>
  );
}
