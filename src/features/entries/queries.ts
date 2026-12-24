import type { SupabaseClient } from "@supabase/supabase-js";
import type { Period } from "@/features/entries/dates";
import {
  type ModuleType,
  modules,
  parseBlock,
} from "@/features/entries/modules/registry";

// Database calls for entries. They take the Supabase client as an argument,
// always one signed in as the user, so RLS applies to every query.
// Since migration 0004 a date can have a day, month, quarter and year entry,
// so every query says which period it means. Most are about days.

// Saves one section of a day (or of a month, quarter or year). Creates the
// entry first if needed. Saving the same section again updates it.
export async function upsertBlock(
  supabase: SupabaseClient,
  userId: string,
  date: string,
  type: string,
  data: unknown,
  period: Period = "day",
): Promise<void> {
  // Upserting the entry also touches its updated_at, so the day shows as
  // edited whenever any section changes.
  const entry = await supabase
    .from("entries")
    .upsert(
      { user_id: userId, period, entry_date: date },
      { onConflict: "user_id,period,entry_date" },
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
  type: string,
  period: Period = "day",
): Promise<void> {
  const entry = await supabase
    .from("entries")
    .select("id")
    .eq("period", period)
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
    .eq("period", "day")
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
    .eq("period", "day")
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

// Chosen sections for several days at once, keyed by date then module type.
// Days with none of those sections are left out.
export async function getBlocksForDates(
  supabase: SupabaseClient,
  dates: string[],
  types: ModuleType[],
): Promise<Record<string, Partial<Record<ModuleType, unknown>>>> {
  const { data, error } = await supabase
    .from("entries")
    .select("entry_date, entry_blocks(type, data)")
    .eq("period", "day")
    .in("entry_date", dates)
    .in("entry_blocks.type", types)
    .returns<
      { entry_date: string; entry_blocks: { type: string; data: unknown }[] }[]
    >();
  if (error) throw error;

  const result: Record<string, Partial<Record<ModuleType, unknown>>> = {};
  for (const entry of data) {
    for (const block of entry.entry_blocks) {
      const parsed = parseBlock(block.type, block.data);
      if (!parsed.ok) continue;
      result[entry.entry_date] ??= {};
      result[entry.entry_date][parsed.type] = parsed.data;
    }
  }
  return result;
}

// All saved sections for several periods, keyed by "period:date" then by
// section type, unchecked: the caller parses them with its own registry.
export async function getPeriodBlocks(
  supabase: SupabaseClient,
  periods: { period: Period; date: string }[],
): Promise<Record<string, Record<string, unknown>>> {
  const { data, error } = await supabase
    .from("entries")
    .select("period, entry_date, entry_blocks(type, data)")
    .in("period", [...new Set(periods.map((p) => p.period))])
    .in("entry_date", [...new Set(periods.map((p) => p.date))])
    .returns<
      {
        period: Period;
        entry_date: string;
        entry_blocks: { type: string; data: unknown }[];
      }[]
    >();
  if (error) throw error;

  const result: Record<string, Record<string, unknown>> = {};
  for (const entry of data) {
    const key = `${entry.period}:${entry.entry_date}`;
    result[key] = Object.fromEntries(
      entry.entry_blocks.map((block) => [block.type, block.data]),
    );
  }
  return result;
}
