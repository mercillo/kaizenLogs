import { monthDays, shiftDate } from "@/features/entries/dates";

// A day counts when you wrote anything at all: any section, or just your
// mood (PLAN decision 14). These only need dates, so they keep working
// after encryption.

// Days in a row up to today. If today doesn't count yet, the streak up to
// yesterday is still alive: you have until the end of today.
export function currentStreak(counted: Set<string>, today: string): number {
  let day = counted.has(today) ? today : shiftDate(today, -1);
  let streak = 0;
  while (counted.has(day)) {
    streak++;
    day = shiftDate(day, -1);
  }
  return streak;
}

// Days counted in a month, out of the days you could have written on
// (from the day your journal started, up to today).
export function monthProgress(
  month: string,
  counted: Set<string>,
  startDate: string,
  today: string,
): { done: number; possible: number } {
  const open = monthDays(month).filter((d) => d >= startDate && d <= today);
  return {
    done: open.filter((d) => counted.has(d)).length,
    possible: open.length,
  };
}

export type StripDay = {
  date: string;
  initial: string; // "M", "T", …
  counted: boolean;
  isToday: boolean;
};

// The streak card's strip: the last 7 days, oldest first, ending today.
export function lastSevenDays(counted: Set<string>, today: string): StripDay[] {
  return Array.from({ length: 7 }, (_, i) => {
    const date = shiftDate(today, i - 6);
    return {
      date,
      initial: new Intl.DateTimeFormat("en-US", {
        timeZone: "UTC",
        weekday: "narrow",
      }).format(new Date(`${date}T12:00:00Z`)),
      counted: counted.has(date),
      isToday: date === today,
    };
  });
}
