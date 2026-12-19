// "Today" depends on where the user is. v1 uses one fixed time zone; a
// per-user setting can replace this later.
export const TIME_ZONE = "America/Los_Angeles";

// YYYY-MM-DD for the given moment in TIME_ZONE ("en-CA" formats as YYYY-MM-DD).
export function todayISO(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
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
