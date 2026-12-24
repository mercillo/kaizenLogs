import { type JournalDays, isEditableDate } from "@/features/entries/dates";
import { DATE_ERROR, type SaveError } from "@/features/entries/validate-save";
import { type MoodId, isMood } from "./moods";

export type ValidMood = { ok: true; date: string; mood: MoodId | null };

// Checks a mood save from the browser. `null` clears the day's mood.
export function validateMood(
  input: { date: unknown; mood: unknown },
  days: JournalDays,
  now: Date = new Date(),
): ValidMood | SaveError {
  if (
    typeof input.date !== "string" ||
    !isEditableDate(input.date, days, now)
  ) {
    return { ok: false, error: DATE_ERROR };
  }
  if (input.mood !== null && !isMood(input.mood)) {
    return { ok: false, error: "Pick one of the moods shown." };
  }
  return { ok: true, date: input.date, mood: input.mood };
}
