// Dates in the journal are plain calendar days ("YYYY-MM-DD"): the day as the
// person lived it. "Today" depends on their time zone, stored in
// user_settings.time_zone.

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

// True for a real calendar date in YYYY-MM-DD form. Rejects 2026-02-30.
export function isValidISODate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

// True for an IANA time zone the runtime knows, such as "America/Los_Angeles".
export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

// Today's date in the given time zone ("en-CA" formats as YYYY-MM-DD).
export function todayIn(timeZone: string, now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

// What decides which days someone can write on: their time zone (for
// "today") and the day their journal starts (the day they joined).
export type JournalDays = { timeZone: string; startDate: string };

// Any real date from the start of their journal to today in their time zone.
// YYYY-MM-DD strings sort the same way as the dates they name. The database
// enforces the same range (a day looser each way, for time zones).
export function isEditableDate(
  value: string,
  { timeZone, startDate }: JournalDays,
  now: Date = new Date(),
): boolean {
  return (
    isValidISODate(value) &&
    value >= startDate &&
    value <= todayIn(timeZone, now)
  );
}

// Moves a YYYY-MM-DD date by whole days: shiftDate("2026-03-01", -1) is
// "2026-02-28". Works in UTC, so daylight saving can't skip or repeat a day.
export function shiftDate(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

// "2026-12-18" -> "Friday, December 18, 2026". Parsed at noon UTC so the
// weekday can't shift a day in any time zone.
export function formatEntryDate(isoDate: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(`${isoDate}T12:00:00Z`));
}

// Picks one item from a list for a date, the same for everyone that day.
// Each day moves `step` places through the list. When `step` shares no
// factor with the list's length, every item comes up once before any
// repeats, and neighbouring days are `step` places apart.
export function pickForDate<T>(
  isoDate: string,
  items: readonly T[],
  step: number,
): T {
  const day = Math.round(Date.parse(`${isoDate}T00:00:00Z`) / 86_400_000);
  const n = items.length;
  return items[(((day * step) % n) + n) % n];
}

// Months are "YYYY-MM", e.g. "2026-12". Years before 1000 aren't accepted
// (the journal can't go back that far, and Date treats them oddly).
const ISO_MONTH = /^[1-9]\d{3}-(0[1-9]|1[0-2])$/;

export function isValidMonth(value: string): boolean {
  return ISO_MONTH.test(value);
}

// "2026-12-18" -> "2026-12"
export function monthOf(isoDate: string): string {
  return isoDate.slice(0, 7);
}

// shiftMonth("2026-12", 1) is "2027-01".
export function shiftMonth(month: string, months: number): string {
  const [year, m] = month.split("-").map(Number);
  return new Date(Date.UTC(year, m - 1 + months, 1)).toISOString().slice(0, 7);
}

// Every date in a month, in order.
export function monthDays(month: string): string[] {
  const days: string[] = [];
  for (
    let day = `${month}-01`;
    monthOf(day) === month;
    day = shiftDate(day, 1)
  ) {
    days.push(day);
  }
  return days;
}

// A month as weeks for a calendar, Sunday first. Days outside the month
// are null.
export function calendarWeeks(month: string): (string | null)[][] {
  const days = monthDays(month);
  const leading = new Date(`${days[0]}T12:00:00Z`).getUTCDay();
  const cells: (string | null)[] = [...Array(leading).fill(null), ...days];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

// "2026-12" -> "December 2026"
export function formatMonth(month: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(new Date(`${month}-15T12:00:00Z`));
}

// The same day `months` months away, moved back to the month's last day if
// that month is shorter: 1 month before 2027-03-31 is 2027-02-28.
export function shiftMonthsClamped(isoDate: string, months: number): string {
  const month = shiftMonth(monthOf(isoDate), months);
  const lastDay = monthDays(month).length;
  const day = Math.min(Number(isoDate.slice(8)), lastDay);
  return `${month}-${String(day).padStart(2, "0")}`;
}

// What an entry covers (migration 0004). Month, quarter and year entries
// are dated their first day.
export type Period = "day" | "month" | "quarter" | "year";
