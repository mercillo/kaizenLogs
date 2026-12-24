import type { SupabaseClient } from "@supabase/supabase-js";
import type { ModuleType } from "@/features/entries/modules/registry";

// Database calls for entries. They take the Supabase client as an argument,
// always one signed in as the user, so RLS applies to every query.

// Saves one section of a day. Creates the day's entry first if needed.
// Saving the same section again updates it (one block per type per day).
export async function upsertBlock(
  supabase: SupabaseClient,
  userId: string,
  date: string,
  type: ModuleType,
  data: unknown,
): Promise<void> {
  // Upserting the entry also touches its updated_at, so the day shows as
  // edited whenever any section changes.
  const entry = await supabase
    .from("entries")
    .upsert(
      { user_id: userId, entry_date: date },
      { onConflict: "user_id,entry_date" },
    )
    .select("id")
    .single<{ id: string }>();
  if (entry.error) throw entry.error;

  const block = await supabase
    .from("entry_blocks")
    .upsert(
      { entry_id: entry.data.id, user_id: userId, type, data },
      { onConflict: "entry_id,type" },
    );
  if (block.error) throw block.error;
}
