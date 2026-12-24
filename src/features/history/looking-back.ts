import { shiftDate, shiftMonthsClamped } from "@/features/entries/dates";

export type LookBack = { label: string; date: string };

// The earlier days the "Looking back" card shows for a given day.
export function lookBackDates(date: string): LookBack[] {
  return [
    { label: "1 week ago", date: shiftDate(date, -7) },
    { label: "1 month ago", date: shiftMonthsClamped(date, -1) },
    { label: "3 months ago", date: shiftMonthsClamped(date, -3) },
    { label: "1 year ago", date: shiftMonthsClamped(date, -12) },
  ];
}
