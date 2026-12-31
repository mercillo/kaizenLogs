import type { SupabaseClient } from "@supabase/supabase-js";
import { type MoodId, isMood } from "./moods";

// Database calls for moods, with a client signed in as the user so RLS
// applies to every query. Reads filter by your id: once friends can see
// moods you share (6.3), RLS alone would also return theirs.

export type DayMood = { mood: MoodId | null; shared: boolean };

export async function getMoodForDate(
  supabase: SupabaseClient,
  userId: string,
  date: string,
): Promise<DayMood> {
  const { data, error } = await supabase
    .from("daily_moods")
    .select("mood, shared")
    .eq("user_id", userId)
    .eq("mood_date", date)
    .maybeSingle<{ mood: string; shared: boolean }>();
  if (error) throw error;
  return data && isMood(data.mood)
    ? { mood: data.mood, shared: data.shared }
    : { mood: null, shared: false };
}

// Moods between two dates (inclusive), keyed by date.
export async function getMoodsBetween(
  supabase: SupabaseClient,
  userId: string,
  from: string,
  to: string,
): Promise<Record<string, MoodId>> {
  const { data, error } = await supabase
    .from("daily_moods")
    .select("mood_date, mood")
    .eq("user_id", userId)
    .gte("mood_date", from)
    .lte("mood_date", to)
    .returns<{ mood_date: string; mood: string }[]>();
  if (error) throw error;
  const moods: Record<string, MoodId> = {};
  for (const row of data) {
    if (isMood(row.mood)) moods[row.mood_date] = row.mood;
  }
  return moods;
}

// Sets the day's mood and whether friends can see it, or clears it with
// null.
export async function setMood(
  supabase: SupabaseClient,
  userId: string,
  date: string,
  mood: MoodId | null,
  shared = false,
): Promise<void> {
  const { error } =
    mood === null
      ? await supabase
          .from("daily_moods")
          .delete()
          .eq("user_id", userId)
          .eq("mood_date", date)
      : await supabase
          .from("daily_moods")
          .upsert(
            { user_id: userId, mood_date: date, mood, shared },
            { onConflict: "user_id,mood_date" },
          );
  if (error) throw error;
}
