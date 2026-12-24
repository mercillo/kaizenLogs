// Runs the real save code (upsertBlock) against the dev database as test
// account A, and shows what lands in the tables. Uses today's date and
// cleans up after itself.
//
// Run: npm run save-check
// Needs in .env.local: RLS_A_EMAIL, RLS_A_PASSWORD (same as rls-check)

import { createClient } from "@supabase/supabase-js";
import { parseBlock } from "../src/features/entries/modules/registry.ts";
import {
  getBlocksForDates,
  saveSection,
  upsertBlock as rawUpsert,
} from "../src/features/entries/queries.ts";

// Today in UTC: the database only accepts entries from the day the account
// was created onwards (migration 0002), so a fixed old date won't do.
const TEST_DATE = new Date().toISOString().slice(0, 10);

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } },
);

// Checks data against the module's rules first, like the server action
// does, so this script can't save a shape the app would reject.
async function upsertBlock(...args: Parameters<typeof rawUpsert>) {
  const [client, userId, date, type, data] = args;
  const parsed = parseBlock(type, data);
  if (!parsed.ok) throw new Error(`Invalid ${type} data: ${parsed.error}`);
  return rawUpsert(client, userId, date, type, parsed.data);
}

let failures = 0;
function check(label: string, passed: boolean, detail = "") {
  if (!passed) failures++;
  console.log(
    `${passed ? "PASS" : "FAIL"}  ${label}${detail ? `  (${detail})` : ""}`,
  );
}

async function readTestDay() {
  const entries = await supabase
    .from("entries")
    .select("id, updated_at")
    .eq("entry_date", TEST_DATE);
  const ids = (entries.data ?? []).map((row) => row.id);
  const blocks = await supabase
    .from("entry_blocks")
    .select("type, data")
    .in("entry_id", ids);
  return { entries: entries.data ?? [], blocks: blocks.data ?? [] };
}

async function main() {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: process.env.RLS_A_EMAIL ?? "",
    password: process.env.RLS_A_PASSWORD ?? "",
  });
  if (error || !data.user) {
    throw new Error(`Couldn't sign in as A: ${error?.message ?? "no user"}`);
  }
  const userId = data.user.id;

  await supabase.from("entries").delete().eq("entry_date", TEST_DATE);
  try {
    await upsertBlock(supabase, userId, TEST_DATE, "grateful", {
      items: ["first"],
    });
    const first = await readTestDay();
    check(
      "First save creates 1 entry and 1 block",
      first.entries.length === 1 && first.blocks.length === 1,
    );

    await new Promise((resolve) => setTimeout(resolve, 50));
    await upsertBlock(supabase, userId, TEST_DATE, "grateful", {
      items: ["second"],
    });
    const second = await readTestDay();
    check(
      "Saving the same section again updates it (no duplicate)",
      second.blocks.length === 1 &&
        JSON.stringify(second.blocks[0].data) === '{"items":["second"]}',
      JSON.stringify(second.blocks[0]?.data),
    );
    check(
      "The day's entry is reused and its updated_at moves",
      second.entries.length === 1 &&
        second.entries[0].id === first.entries[0].id &&
        second.entries[0].updated_at > first.entries[0].updated_at,
    );

    await upsertBlock(supabase, userId, TEST_DATE, "affirmation", {
      text: "I can do this.",
    });
    const third = await readTestDay();
    check(
      "A second section adds a second block to the same entry",
      third.entries.length === 1 && third.blocks.length === 2,
      third.blocks.map((block) => block.type).join(", "),
    );

    // Loading several days at once (Looking back, step 4.2) returns only the
    // sections asked for, and leaves out days with none.
    const several = await getBlocksForDates(
      supabase,
      [TEST_DATE, "2000-01-01"],
      ["grateful"],
    );
    check(
      "Loading several days returns only the chosen sections",
      JSON.stringify(several) ===
        JSON.stringify({ [TEST_DATE]: { grateful: { items: ["second"] } } }),
      JSON.stringify(several),
    );

    // Emptying a section removes its block (step 4.1), so the day only
    // counts as written when something is there.
    await saveSection(supabase, userId, TEST_DATE, "affirmation", { text: "" });
    const fourth = await readTestDay();
    check(
      "Saving an emptied section removes its block",
      fourth.blocks.length === 1 && fourth.blocks[0].type === "grateful",
      fourth.blocks.map((block) => block.type).join(", "),
    );
  } finally {
    await supabase.from("entries").delete().eq("entry_date", TEST_DATE);
    const left = await readTestDay();
    check("Cleanup leaves nothing behind", left.entries.length === 0);
    await supabase.auth.signOut({ scope: "local" });
  }

  console.log(
    failures ? `\n${failures} check(s) FAILED` : "\nAll checks passed",
  );
  process.exitCode = failures ? 1 : 0;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
