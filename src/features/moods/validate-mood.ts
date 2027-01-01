import { type JournalDays, isEditableDate } from "@/features/entries/dates";
import { DATE_ERROR, type SaveError } from "@/features/entries/validate-save";
import { type Feeling, toFeeling } from "./moods";

export type ValidMood = {
  ok: true;
  date: string;
  feeling: Feeling | null;
  shared: boolean;
};

// Checks a mood save from the browser. A null feeling clears the day's mood.
// `feeling` is { mood } for one from the list, or { mood: "custom", label,
// emoji } for your own. `shared`: whether friends can see it (missing means
// no).
export function validateMood(
  input: { date: unknown; feeling: unknown; shared?: unknown },
  days: JournalDays,
  now: Date = new Date(),
): ValidMood | SaveError {
  if (
    typeof input.date !== "string" ||
    !isEditableDate(input.date, days, now)
  ) {
    return { ok: false, error: DATE_ERROR };
  }
  let feeling: Feeling | null = null;
  if (input.feeling !== null) {
    const raw = input.feeling;
    feeling =
      typeof raw === "object" && raw !== null
        ? toFeeling(
            (raw as Record<string, unknown>).mood,
            (raw as Record<string, unknown>).label,
            (raw as Record<string, unknown>).emoji,
          )
        : null;
    if (feeling === null) {
      const custom =
        typeof raw === "object" &&
        raw !== null &&
        (raw as Record<string, unknown>).mood === "custom";
      return {
        ok: false,
        error: custom
          ? "Use a short word (up to 24 characters) and one emoji."
          : "Pick one of the moods shown.",
      };
    }
  }
  if (input.shared !== undefined && typeof input.shared !== "boolean") {
    return { ok: false, error: "Couldn't save the sharing choice." };
  }
  return {
    ok: true,
    date: input.date,
    feeling,
    // A cleared mood is never shared.
    shared: feeling !== null && input.shared === true,
  };
}
