import type { SupabaseClient } from "@supabase/supabase-js";
import { type Feeling, feelingColumns, toFeeling } from "./moods";

// Database calls for moods, with a client signed in as the user so RLS
// applies to every query. Reads filter by your id: friends can see moods
// you share (0008), so RLS alone would also return theirs.

export type DayMood = { feeling: Feeling | null; shared: boolean };

type MoodRow = {
  mood: string;
  custom_label: string | null;
  custom_emoji: string | null;
};
export const MOOD_COLUMNS = "mood, custom_label, custom_emoji";

export function feelingFromRow(row: MoodRow): Feeling | null {
  return toFeeling(row.mood, row.custom_label, row.custom_emoji);
}

export async function getMoodForDate(
  supabase: SupabaseClient,
  userId: string,
  date: string,
): Promise<DayMood> {
  const { data, error } = await supabase
    .from("daily_moods")
    .select(`${MOOD_COLUMNS}, shared`)
    .eq("user_id", userId)
    .eq("mood_date", date)
    .maybeSingle<MoodRow & { shared: boolean }>();
  if (error) throw error;
  const feeling = data ? feelingFromRow(data) : null;
  return feeling
    ? { feeling, shared: data!.shared }
    : { feeling: null, shared: false };
}

// Moods between two dates (inclusive), keyed by date.
export async function getMoodsBetween(
  supabase: SupabaseClient,
  userId: string,
  from: string,
  to: string,
): Promise<Record<string, Feeling>> {
  const { data, error } = await supabase
    .from("daily_moods")
    .select(`mood_date, ${MOOD_COLUMNS}`)
    .eq("user_id", userId)
    .gte("mood_date", from)
    .lte("mood_date", to)
    .returns<(MoodRow & { mood_date: string })[]>();
  if (error) throw error;
  const moods: Record<string, Feeling> = {};
  for (const row of data) {
    const feeling = feelingFromRow(row);
    if (feeling) moods[row.mood_date] = feeling;
  }
  return moods;
}

// Sets the day's mood and whether friends can see it, or clears it with
// null.
export async function setMood(
  supabase: SupabaseClient,
  userId: string,
  date: string,
  feeling: Feeling | null,
  shared = false,
): Promise<void> {
  const { error } =
    feeling === null
      ? await supabase
          .from("daily_moods")
          .delete()
          .eq("user_id", userId)
          .eq("mood_date", date)
      : await supabase.from("daily_moods").upsert(
          {
            user_id: userId,
            mood_date: date,
            ...feelingColumns(feeling),
            shared,
          },
          { onConflict: "user_id,mood_date" },
        );
  if (error) throw error;
}
