import {
  formatMonth,
  monthOf,
  shiftDate,
  shiftMonth,
} from "@/features/entries/dates";

// Goals belong to a year, a quarter or a month. Each is identified by its
// first day: "2027-01-01" is the year 2027, Q1 2027 and January 2027.
export type GoalPeriod = "year" | "quarter" | "month";

export const GOAL_PERIODS: readonly GoalPeriod[] = ["year", "quarter", "month"];

const MONTHS_IN: Record<GoalPeriod, number> = {
  year: 12,
  quarter: 3,
  month: 1,
};

// The first day of the year, quarter or month that contains a date.
export function periodStart(period: GoalPeriod, isoDate: string): string {
  const year = isoDate.slice(0, 4);
  const month = Number(isoDate.slice(5, 7));
  if (period === "year") return `${year}-01-01`;
  if (period === "month") return `${monthOf(isoDate)}-01`;
  const firstMonth = month - ((month - 1) % 3);
  return `${year}-${String(firstMonth).padStart(2, "0")}-01`;
}

export function isPeriodStart(period: GoalPeriod, isoDate: string): boolean {
  return periodStart(period, isoDate) === isoDate;
}

// The first day of the period `steps` periods away.
export function shiftPeriod(
  period: GoalPeriod,
  start: string,
  steps: number,
): string {
  return `${shiftMonth(monthOf(start), steps * MONTHS_IN[period])}-01`;
}

export function periodEnd(period: GoalPeriod, start: string): string {
  return shiftDate(shiftPeriod(period, start, 1), -1);
}

const SHORT_MONTH = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "short",
});
const shortMonth = (isoDate: string) =>
  SHORT_MONTH.format(new Date(`${isoDate}T12:00:00Z`));

// "2027", "Q1 2027", "January 2027"
export function periodLabel(period: GoalPeriod, start: string): string {
  const year = start.slice(0, 4);
  if (period === "year") return year;
  if (period === "month") return formatMonth(monthOf(start));
  const quarter = (Number(start.slice(5, 7)) + 2) / 3;
  return `Q${quarter} ${year}`;
}

// "Jan–Mar" for a quarter; nothing for the others.
export function periodRange(period: GoalPeriod, start: string): string | null {
  if (period !== "quarter") return null;
  return `${shortMonth(start)}–${shortMonth(periodEnd(period, start))}`;
}

// Days from `today` to `due` (negative once it's past).
export function daysUntil(today: string, due: string): number {
  return Math.round(
    (Date.parse(`${due}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) /
      86_400_000,
  );
}

// "due today", "due in 12 days", "1 day overdue"
export function dueLabel(today: string, due: string): string {
  const days = daysUntil(today, due);
  if (days === 0) return "due today";
  if (days > 0) return `due in ${days} day${days === 1 ? "" : "s"}`;
  return `${-days} day${days === -1 ? "" : "s"} overdue`;
}

// The periods to review on a given day: in the last 3 days of a year,
// quarter or month, that period; in the first 3 days of the next, the one
// that just ended. E.g. 31 Dec: December, Q4 and the year; 2 Jan: the
// same; 10 Jan: none.
export const REVIEW_DAYS = 3;

export function reviewsDue(
  isoDate: string,
): { period: GoalPeriod; start: string }[] {
  const due: { period: GoalPeriod; start: string }[] = [];
  for (const period of GOAL_PERIODS) {
    const start = periodStart(period, isoDate);
    if (daysUntil(isoDate, periodEnd(period, start)) < REVIEW_DAYS) {
      due.push({ period, start });
    } else if (daysUntil(start, isoDate) < REVIEW_DAYS) {
      due.push({ period, start: shiftPeriod(period, start, -1) });
    }
  }
  return due;
}
