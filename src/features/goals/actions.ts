"use server";

import { getUserId } from "@/features/auth/user";
import { deleteBlock, upsertBlock } from "@/features/entries/queries";
import type { SaveError } from "@/features/entries/validate-save";
import { messageForDatabaseError } from "@/features/entries/write-errors";
import { getMySettings } from "@/features/settings/queries";
import { createClient } from "@/lib/supabase/server";
import { periodSections } from "./registry";
import { validatePeriodSave } from "./validate";

// Autosave for a year's, quarter's or month's goals or review. An emptied
// section is removed, like on days.
export async function savePeriodBlock(
  period: unknown,
  start: unknown,
  type: unknown,
  data: unknown,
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

  const checked = validatePeriodSave({ period, start, type, data }, settings);
  if (!checked.ok) return checked;

  try {
    const supabase = await createClient();
    const definition = periodSections[checked.period][checked.type];
    if (definition.isEmpty(checked.data)) {
      await deleteBlock(supabase, checked.start, checked.type, checked.period);
    } else {
      await upsertBlock(
        supabase,
        userId,
        checked.start,
        checked.type,
        checked.data,
        checked.period,
      );
    }
  } catch (error) {
    const code = (error as { code?: string }).code ?? "unknown";
    console.error(
      `savePeriodBlock failed (${checked.period}/${checked.type}): ${code}`,
    );
    return { ok: false, error: messageForDatabaseError(code) };
  }
  return { ok: true };
}
