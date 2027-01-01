"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getUserId } from "@/features/auth/user";
import { isValidTimeZone } from "@/features/entries/dates";
import { createClient } from "@/lib/supabase/server";
import { getMySettings } from "./queries";
import { keepRetired, parseSections } from "./sections";

export type SettingsResult = { ok: true } | { ok: false; error: string };

const SIGNED_OUT = "You've been signed out. Sign in again.";
const BAD_SECTIONS = "Pick at least one section.";

// The end of the welcome screen: creates your settings with the browser's
// time zone and the sections you chose, then opens today. Creating the
// settings row is what marks the welcome screen as done.
export async function finishWelcome(
  timeZone: unknown,
  sections: unknown,
): Promise<SettingsResult> {
  const chosen = parseSections(sections);
  if (!chosen) return { ok: false, error: BAD_SECTIONS };
  const userId = await getUserId();
  if (!userId) return { ok: false, error: SIGNED_OUT };

  const supabase = await createClient();
  const { error } = await supabase.from("user_settings").upsert(
    {
      user_id: userId,
      time_zone:
        typeof timeZone === "string" && isValidTimeZone(timeZone)
          ? timeZone
          : "UTC",
      modules: chosen,
    },
    // Already set up (e.g. a second tab): keep what's there.
    { onConflict: "user_id", ignoreDuplicates: true },
  );
  if (error) {
    console.error(`finishWelcome failed: ${error.code}`);
    return { ok: false, error: "Couldn't save. Try again." };
  }
  redirect("/today");
}

// "Customize your day": which sections show, in which order. Turning one
// off only hides it; what you wrote stays and comes back if you turn it on.
export async function saveSections(sections: unknown): Promise<SettingsResult> {
  const chosen = parseSections(sections);
  if (!chosen) return { ok: false, error: BAD_SECTIONS };
  const [userId, settings] = await Promise.all([getUserId(), getMySettings()]);
  if (!userId) return { ok: false, error: SIGNED_OUT };
  if (!settings) return { ok: false, error: "Finish setting up first." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("user_settings")
    .update({ modules: keepRetired(chosen, settings.modules) })
    .eq("user_id", userId);
  if (error) {
    console.error(`saveSections failed: ${error.code}`);
    return { ok: false, error: "Couldn't save. Try again." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

// Friends settings: ask before sharing each day's mood or always share, and
// whether friends see your streak.
export async function saveFriendSettings(
  moodSharing: unknown,
  shareStreak: unknown,
): Promise<SettingsResult> {
  if (
    (moodSharing !== "ask" && moodSharing !== "always") ||
    typeof shareStreak !== "boolean"
  ) {
    return { ok: false, error: "Couldn't save. Try again." };
  }
  const userId = await getUserId();
  if (!userId) return { ok: false, error: SIGNED_OUT };

  const supabase = await createClient();
  const { error } = await supabase
    .from("user_settings")
    .update({ mood_sharing: moodSharing, share_streak: shareStreak })
    .eq("user_id", userId);
  if (error) {
    console.error(`saveFriendSettings failed: ${error.code}`);
    return { ok: false, error: "Couldn't save. Try again." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

// Your time zone decides which day "today" is. Only names the runtime knows
// (e.g. "America/Los_Angeles") are accepted.
export async function saveTimeZone(timeZone: unknown): Promise<SettingsResult> {
  if (typeof timeZone !== "string" || !isValidTimeZone(timeZone)) {
    return { ok: false, error: "That time zone isn't recognised." };
  }
  const userId = await getUserId();
  if (!userId) return { ok: false, error: SIGNED_OUT };

  const supabase = await createClient();
  const { error } = await supabase
    .from("user_settings")
    .update({ time_zone: timeZone })
    .eq("user_id", userId);
  if (error) {
    console.error(`saveTimeZone failed: ${error.code}`);
    return { ok: false, error: "Couldn't save. Try again." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export type DeleteAccountState = { error?: string };

// Deletes your account and everything in it (migration 0009: the database
// deletes only the caller's own account; every table cascades). Then clears
// the sign-in cookie and opens the sign-in page.
export async function deleteAccount(
  _prev: DeleteAccountState,
  formData: FormData,
): Promise<DeleteAccountState> {
  const confirm = String(formData.get("confirm") ?? "")
    .trim()
    .toLowerCase();
  if (confirm !== "delete") return { error: 'Type "delete" to confirm.' };
  const userId = await getUserId();
  if (!userId) return { error: SIGNED_OUT };

  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_my_account", { confirm });
  if (error) {
    console.error(`deleteAccount failed: ${error.code}`);
    return { error: "Couldn't delete your account. Try again." };
  }
  // The session is already gone on the server; this only clears cookies.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login?deleted=1");
}
