"use server";

import { requireUser } from "@/features/auth/user";
import { isValidTimeZone } from "@/features/entries/dates";
import { createClient } from "@/lib/supabase/server";

// Creates the settings row on first sign-in, with the browser's time zone.
// Never overwrites existing settings: changing them is /settings' job.
export async function createSettings(timeZone: string): Promise<void> {
  await requireUser();
  const supabase = await createClient();
  await supabase
    .from("user_settings")
    .upsert(
      { time_zone: isValidTimeZone(timeZone) ? timeZone : "UTC" },
      { onConflict: "user_id", ignoreDuplicates: true },
    );
}
