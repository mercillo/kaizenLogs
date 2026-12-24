import type { SupabaseClient } from "@supabase/supabase-js";
import { type MoodId, isMood } from "./moods";

// Database calls for moods, with a client signed in as the user so RLS
// applies to every query.

export async function getMoodForDate(
  supabase: SupabaseClient,
  date: string,
): Promise<MoodId | null> {
  const { data, error } = await supabase
    .from("daily_moods")
    .select("mood")
    .eq("mood_date", date)
    .maybeSingle<{ mood: string }>();
  if (error) throw error;
  return data && isMood(data.mood) ? data.mood : null;
}

// Moods between two dates (inclusive), keyed by date.
export async function getMoodsBetween(
  supabase: SupabaseClient,
  from: string,
  to: string,
): Promise<Record<string, MoodId>> {
  const { data, error } = await supabase
    .from("daily_moods")
    .select("mood_date, mood")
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

// Sets the day's mood, or clears it with null.
export async function setMood(
  supabase: SupabaseClient,
  userId: string,
  date: string,
  mood: MoodId | null,
): Promise<void> {
  const { error } =
    mood === null
      ? await supabase.from("daily_moods").delete().eq("mood_date", date)
      : await supabase
          .from("daily_moods")
          .upsert(
            { user_id: userId, mood_date: date, mood },
            { onConflict: "user_id,mood_date" },
          );
  if (error) throw error;
}
