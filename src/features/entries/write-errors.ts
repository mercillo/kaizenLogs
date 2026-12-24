import { DATE_ERROR } from "@/features/entries/validate-save";

export const GENERIC_SAVE_ERROR = "Couldn't save. Please try again.";

// Limits the database enforces (migration 0002), in words for the writer.
const DATABASE_ERRORS: Record<string, string> = {
  KL429: "You're saving very fast. Wait a minute, then retry.",
  "23514": DATE_ERROR,
};

export function messageForDatabaseError(code: string): string {
  return DATABASE_ERRORS[code] ?? GENERIC_SAVE_ERROR;
}
