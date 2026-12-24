import "server-only";
import { cache } from "react";
import type { ModuleType } from "@/features/entries/modules/registry";
import { createClient } from "@/lib/supabase/server";

export type UserSettings = {
  modules: ModuleType[];
  timeZone: string;
};

// The signed-in user's settings, or null before their first save.
// RLS limits the query to their own row. cache() runs it once per request.
export const getMySettings = cache(async (): Promise<UserSettings | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_settings")
    .select("modules, time_zone")
    .maybeSingle<{ modules: ModuleType[]; time_zone: string }>();
  if (error) throw error;
  return data ? { modules: data.modules, timeZone: data.time_zone } : null;
});
