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
