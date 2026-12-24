import "server-only";
import { cache } from "react";
import { todayIn } from "@/features/entries/dates";
import type { ModuleType } from "@/features/entries/modules/registry";
import { createClient } from "@/lib/supabase/server";

export type UserSettings = {
  modules: ModuleType[];
  timeZone: string;
  // The first day they can write on: the day their settings were created
  // (their first sign-in), in their time zone.
  startDate: string;
};

// The signed-in user's settings, or null before their first save.
// RLS limits the query to their own row. cache() runs it once per request.
export const getMySettings = cache(async (): Promise<UserSettings | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_settings")
    .select("modules, time_zone, created_at")
    .maybeSingle<{
      modules: ModuleType[];
      time_zone: string;
      created_at: string;
    }>();
  if (error) throw error;
  if (!data) return null;
  return {
    modules: data.modules,
    timeZone: data.time_zone,
    startDate: todayIn(data.time_zone, new Date(data.created_at)),
  };
});
