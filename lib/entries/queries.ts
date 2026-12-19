import "server-only";
import { createClient } from "@/lib/supabase/server";

// Every query runs as the signed-in user, so RLS limits it to their rows.
// The user_id filters below are a second line of defense, not the only one.

export type Entry = {
  id: string;
  entryDate: string;
  body: string;
  updatedAt: string;
};

type EntryRow = {
  id: string;
  entry_date: string;
  body: string;
  updated_at: string;
};

const COLUMNS = "id, entry_date, body, updated_at";

function toEntry(row: EntryRow): Entry {
  return {
    id: row.id,
    entryDate: row.entry_date,
    body: row.body,
    updatedAt: row.updated_at,
  };
}

export async function getEntryForDate(
  userId: string,
  entryDate: string,
): Promise<Entry | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("entries")
    .select(COLUMNS)
    .eq("user_id", userId)
    .eq("entry_date", entryDate)
    .maybeSingle<EntryRow>();
  if (error) throw error;
  return data ? toEntry(data) : null;
}

export async function listEntries(userId: string, limit = 60): Promise<Entry[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("entries")
    .select(COLUMNS)
    .eq("user_id", userId)
    .order("entry_date", { ascending: false })
    .limit(limit)
    .returns<EntryRow[]>();
  if (error) throw error;
  return data.map(toEntry);
}

// One entry per day: saving again updates the same row.
export async function saveEntry(
  userId: string,
  entryDate: string,
  body: string,
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("entries")
    .upsert(
      { user_id: userId, entry_date: entryDate, body },
      { onConflict: "user_id,entry_date" },
    );
  if (error) throw error;
}
