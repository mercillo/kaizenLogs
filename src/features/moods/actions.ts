"use server";

import { getUserId } from "@/features/auth/user";
import type { SaveError } from "@/features/entries/validate-save";
import { messageForDatabaseError } from "@/features/entries/write-errors";
import { getMySettings } from "@/features/settings/queries";
import { createClient } from "@/lib/supabase/server";
import { setMood } from "./queries";
import { validateMood } from "./validate-mood";

// Saves the day's mood (null clears it). Returns an error instead of
// throwing, like saveBlock.
export async function saveMood(
  date: unknown,
  mood: unknown,
): Promise<{ ok: true } | SaveError> {
  const userId = await getUserId();
  if (!userId) {
    return {
      ok: false,
      error: "You've been signed out. Sign in again to save.",
    };
  }
  const settings = await getMySettings();
  if (!settings) {
    return {
      ok: false,
      error: "Your journal is still being set up. Try again.",
    };
  }

  const checked = validateMood({ date, mood }, settings);
  if (!checked.ok) return checked;

  try {
    await setMood(await createClient(), userId, checked.date, checked.mood);
  } catch (error) {
    const code = (error as { code?: string }).code ?? "unknown";
    console.error(`saveMood failed: ${code}`);
    return { ok: false, error: messageForDatabaseError(code) };
  }
  return { ok: true };
}
