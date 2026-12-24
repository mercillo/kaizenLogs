import { type JournalDays, isEditableDate } from "@/features/entries/dates";
import {
  type ModuleType,
  parseBlock,
} from "@/features/entries/modules/registry";

export type ValidSave = {
  ok: true;
  date: string;
  type: ModuleType;
  data: unknown;
};
export type SaveError = { ok: false; error: string };

export const DATE_ERROR =
  "You can write on any day from when you joined up to today.";

// Checks one section save from the browser before anything touches the
// database. Inputs are `unknown` because a server action can be called with
// anything, not just what our form sends.
export function validateSave(
  input: { date: unknown; type: unknown; data: unknown },
  days: JournalDays,
  now: Date = new Date(),
): ValidSave | SaveError {
  if (
    typeof input.date !== "string" ||
    !isEditableDate(input.date, days, now)
  ) {
    return { ok: false, error: DATE_ERROR };
  }
  const block = parseBlock(input.type, input.data);
  if (!block.ok) {
    return block;
  }
  return { ok: true, date: input.date, type: block.type, data: block.data };
}
