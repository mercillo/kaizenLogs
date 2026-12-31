import { type JournalDays, isEditableDate } from "@/features/entries/dates";
import { DATE_ERROR, type SaveError } from "@/features/entries/validate-save";
import { type MoodId, isMood } from "./moods";

export type ValidMood = {
  ok: true;
  date: string;
  mood: MoodId | null;
  shared: boolean;
};

// Checks a mood save from the browser. `null` clears the day's mood.
// `shared`: whether friends can see it (missing means no).
export function validateMood(
  input: { date: unknown; mood: unknown; shared?: unknown },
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
  if (input.shared !== undefined && typeof input.shared !== "boolean") {
    return { ok: false, error: "Couldn't save the sharing choice." };
  }
  return {
    ok: true,
    date: input.date,
    mood: input.mood,
    // A cleared mood is never shared.
    shared: input.mood !== null && input.shared === true,
  };
}
