// Small rules for the friends feed, kept apart from the page so they can be
// tested. Dates are YYYY-MM-DD; "today" is the viewer's.
import { shiftDate } from "@/features/entries/dates";
import type { Feeling, MoodId } from "@/features/moods/moods";

// The feed starts with a week; each "Show older" adds one, up to 12 weeks.
export const FEED_DAYS_PER_PAGE = 7;
export const FEED_MAX_WEEKS = 12;

// ?weeks= from the URL, as a whole number from 1 to FEED_MAX_WEEKS.
export function parseWeeks(value: unknown): number {
  const n = typeof value === "string" ? Number(value) : NaN;
  if (!Number.isInteger(n) || n < 1) return 1;
  return Math.min(n, FEED_MAX_WEEKS);
}

// The first day shown for that many weeks: 1 week is today and the 6 days
// before it.
export function feedStart(today: string, weeks: number): string {
  return shiftDate(today, -(weeks * FEED_DAYS_PER_PAGE - 1));
}

// "Today · Dec 30", "Yesterday · Dec 29", "Sunday · Dec 28". A friend a
// time zone ahead can already be on tomorrow: that still reads as today.
export function feedDayLabel(date: string, today: string): string {
  const at = new Date(`${date}T12:00:00Z`);
  const short = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
  }).format(at);
  let day: string;
  if (date >= today) day = "Today";
  else if (date === shiftDate(today, -1)) day = "Yesterday";
  else
    day = new Intl.DateTimeFormat("en-US", {
      timeZone: "UTC",
      weekday: "long",
    }).format(at);
  return `${day} · ${short}`;
}

// "feels" for today, "felt" for any earlier day.
export function feelsVerb(date: string, today: string): "feels" | "felt" {
  return date >= today ? "feels" : "felt";
}

const HARD_MOODS: readonly MoodId[] = [
  "stressed",
  "anxious",
  "sad",
  "angry",
  "sick",
];

// Suggest checking in only for a hard mood that's recent: today or yesterday.
// Older ones have passed; a nudge then would feel odd. A custom feeling
// never suggests it: the app can't tell what the word means.
export function suggestCheckIn(
  feeling: Feeling,
  date: string,
  today: string,
): boolean {
  return (
    feeling.mood !== "custom" &&
    HARD_MOODS.includes(feeling.mood) &&
    date >= shiftDate(today, -1)
  );
}

// Streaks show from 2 days up (friend_streaks() already filters; this keeps
// the page honest if that ever changes).
export const MIN_SHOWN_STREAK = 2;
