import type { SupabaseClient } from "@supabase/supabase-js";
import {
  type ModuleType,
  modules,
  parseBlock,
} from "@/features/entries/modules/registry";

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

// Saves a section, or removes it if it's now empty, so a day only counts
// as written when something is actually there.
export async function saveSection(
  supabase: SupabaseClient,
  userId: string,
  date: string,
  type: ModuleType,
  data: unknown,
): Promise<void> {
  if (modules[type].isEmpty(data)) {
    await deleteBlock(supabase, date, type);
  } else {
    await upsertBlock(supabase, userId, date, type, data);
  }
}

// Removes one section from a day, e.g. after everything in it was deleted.
// The day's entry stays; a day counts as written only if it has a block.
export async function deleteBlock(
  supabase: SupabaseClient,
  date: string,
  type: ModuleType,
): Promise<void> {
  const entry = await supabase
    .from("entries")
    .select("id")
    .eq("entry_date", date)
    .maybeSingle<{ id: string }>();
  if (entry.error) throw entry.error;
  if (!entry.data) return;

  const block = await supabase
    .from("entry_blocks")
    .delete()
    .eq("entry_id", entry.data.id)
    .eq("type", type);
  if (block.error) throw block.error;
}

// Days between two dates (inclusive) that have at least one saved section.
export async function getWrittenDays(
  supabase: SupabaseClient,
  from: string,
  to: string,
): Promise<Set<string>> {
  const { data, error } = await supabase
    .from("entries")
    .select("entry_date, entry_blocks(type)")
    .gte("entry_date", from)
    .lte("entry_date", to)
    .returns<{ entry_date: string; entry_blocks: { type: string }[] }[]>();
  if (error) throw error;
  return new Set(
    data
      .filter((entry) => entry.entry_blocks.length > 0)
      .map((entry) => entry.entry_date),
  );
}

// The saved sections for one day, keyed by module type. Empty if the day
// has no entry yet. Content that no longer fits its module (for example
// after a limit changed) is left out rather than shown half-broken.
export async function getBlocksForDate(
  supabase: SupabaseClient,
  date: string,
): Promise<Partial<Record<ModuleType, unknown>>> {
  const entry = await supabase
    .from("entries")
    .select("id")
    .eq("entry_date", date)
    .maybeSingle<{ id: string }>();
  if (entry.error) throw entry.error;
  if (!entry.data) return {};

  const blocks = await supabase
    .from("entry_blocks")
    .select("type, data")
    .eq("entry_id", entry.data.id)
    .returns<{ type: string; data: unknown }[]>();
  if (blocks.error) throw blocks.error;

  const result: Partial<Record<ModuleType, unknown>> = {};
  for (const block of blocks.data) {
    const parsed = parseBlock(block.type, block.data);
    if (parsed.ok) result[parsed.type] = parsed.data;
  }
  return result;
}
