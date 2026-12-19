import { z } from "zod";

export const MAX_BODY_LENGTH = 20000;

// Matches the check constraint in supabase/migrations/0001_entries.sql.
export const entrySchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Write something before saving.")
    .max(MAX_BODY_LENGTH, `Keep it under ${MAX_BODY_LENGTH} characters.`),
});
