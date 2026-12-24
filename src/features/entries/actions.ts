"use server";

import { getUserId } from "@/features/auth/user";
import { upsertBlock } from "@/features/entries/queries";
import { type SaveError, validateSave } from "@/features/entries/validate-save";
import { getMySettings } from "@/features/settings/queries";
import { createClient } from "@/lib/supabase/server";

export type SaveBlockResult = { ok: true } | SaveError;

// Autosave for one section. Returns an error instead of redirecting, so a
// failed save never navigates away from what someone is typing.
export async function saveBlock(
  date: unknown,
  type: unknown,
  data: unknown,
): Promise<SaveBlockResult> {
  const userId = await getUserId();
  if (!userId) {
    return {
      ok: false,
      error: "You've been signed out. Sign in again to save.",
    };
  }

  const settings = await getMySettings();
  const checked = validateSave(
    { date, type, data },
    settings?.timeZone ?? "UTC",
  );
  if (!checked.ok) {
    return checked;
  }

  try {
    const supabase = await createClient();
    await upsertBlock(
      supabase,
      userId,
      checked.date,
      checked.type,
      checked.data,
    );
  } catch (error) {
    // Log the error code only, never the content someone wrote.
    const code = (error as { code?: string }).code ?? "unknown";
    console.error(`saveBlock failed (${checked.type}): ${code}`);
    return { ok: false, error: "Couldn't save. Please try again." };
  }
  return { ok: true };
}
