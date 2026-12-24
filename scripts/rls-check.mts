// Proves Row Level Security keeps users apart, against the real dev database.
//
// Signs in as two test accounts (A and B) with the publishable key, exactly
// like the app does, then has B try to read, change and delete A's rows.
// Uses today's date (UTC) and cleans up after itself.
//
// Run: npm run rls-check
// Needs in .env.local (never commit these):
//   RLS_A_EMAIL, RLS_A_PASSWORD, RLS_B_EMAIL, RLS_B_PASSWORD

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Today in UTC: the database only accepts entries from the day the account
// was created onwards (migration 0002), so a fixed old date won't do.
const TEST_DATE = new Date().toISOString().slice(0, 10);

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const accounts = {
  A: [process.env.RLS_A_EMAIL, process.env.RLS_A_PASSWORD],
  B: [process.env.RLS_B_EMAIL, process.env.RLS_B_PASSWORD],
} as const;

let failures = 0;
function check(label: string, passed: boolean, detail = "") {
  if (!passed) failures++;
  console.log(
    `${passed ? "PASS" : "FAIL"}  ${label}${detail ? `  (${detail})` : ""}`,
  );
}

function newClient() {
  return createClient(url!, key!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function signIn(name: keyof typeof accounts) {
  const [email, password] = accounts[name];
  const client = newClient();
  const { data, error } = await client.auth.signInWithPassword({
    email: email!,
    password: password!,
  });
  if (error || !data.user) {
    throw new Error(
      `Couldn't sign in as ${name}: ${error?.message ?? "no user"}`,
    );
  }
  return { client, userId: data.user.id };
}

async function removeTestEntry(client: SupabaseClient) {
  // Blocks go with it (on delete cascade).
  await client.from("entries").delete().eq("entry_date", TEST_DATE);
  await client.from("daily_moods").delete().eq("mood_date", TEST_DATE);
  await client.from("entries").delete().neq("period", "day");
}

async function main() {
  const missing = Object.entries({
    NEXT_PUBLIC_SUPABASE_URL: url,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key,
    RLS_A_EMAIL: accounts.A[0],
    RLS_A_PASSWORD: accounts.A[1],
    RLS_B_EMAIL: accounts.B[0],
    RLS_B_PASSWORD: accounts.B[1],
  })
    .filter(([, value]) => !value)
    .map(([name]) => name);
  if (missing.length) {
    console.error(`Missing in .env.local: ${missing.join(", ")}`);
    process.exit(2);
  }

  const a = await signIn("A");
  const b = await signIn("B");
  if (a.userId === b.userId) {
    throw new Error("A and B are the same user. Use two different accounts.");
  }

  // Start clean in case an earlier run stopped halfway.
  await removeTestEntry(a.client);
  await removeTestEntry(b.client);

  try {
    // --- A works with their own rows -------------------------------------
    const entry = await a.client
      .from("entries")
      .insert({ entry_date: TEST_DATE })
      .select("id, user_id")
      .single();
    check(
      "A creates an entry",
      !entry.error && entry.data?.user_id === a.userId,
      entry.error?.message,
    );
    if (!entry.data) return;
    const entryId = entry.data.id;

    const block = await a.client
      .from("entry_blocks")
      .insert({ entry_id: entryId, type: "grateful", data: ["rls check"] })
      .select("id")
      .single();
    check("A adds a block to it", !block.error, block.error?.message);
    const blockId = block.data?.id;

    const own = await a.client
      .from("entry_blocks")
      .select("data")
      .eq("entry_id", entryId);
    check(
      "A reads their own block back",
      own.data?.length === 1,
      own.error?.message,
    );

    // --- B tries to reach A's rows ---------------------------------------
    const bEntries = await b.client
      .from("entries")
      .select("id")
      .eq("id", entryId);
    check(
      "B can't see A's entry",
      bEntries.data?.length === 0,
      bEntries.error?.message,
    );

    const bBlocks = await b.client
      .from("entry_blocks")
      .select("id")
      .eq("entry_id", entryId);
    check(
      "B can't see A's blocks",
      bBlocks.data?.length === 0,
      bBlocks.error?.message,
    );

    const bSettings = await b.client
      .from("user_settings")
      .select("user_id")
      .eq("user_id", a.userId);
    check(
      "B can't see A's settings",
      bSettings.data?.length === 0,
      bSettings.error?.message,
    );

    const bUpdate = await b.client
      .from("entry_blocks")
      .update({ data: ["changed by B"] })
      .eq("id", blockId!)
      .select("id");
    check(
      "B updating A's block changes nothing",
      bUpdate.data?.length === 0,
      bUpdate.error?.message,
    );

    const bDelete = await b.client
      .from("entries")
      .delete()
      .eq("id", entryId)
      .select("id");
    check(
      "B deleting A's entry removes nothing",
      bDelete.data?.length === 0,
      bDelete.error?.message,
    );

    const after = await a.client
      .from("entry_blocks")
      .select("data")
      .eq("id", blockId!)
      .single();
    check(
      "A's block is unchanged afterwards",
      JSON.stringify(after.data?.data) === JSON.stringify(["rls check"]),
      after.error?.message,
    );

    const bInsert = await b.client
      .from("entries")
      .insert({ user_id: a.userId, entry_date: TEST_DATE });
    check(
      "B inserting an entry as A is rejected",
      !!bInsert.error,
      bInsert.error?.code,
    );

    const bAttach = await b.client
      .from("entry_blocks")
      .insert({ entry_id: entryId, type: "lesson", data: "from B" });
    check(
      "B adding a block to A's entry is rejected",
      !!bAttach.error,
      bAttach.error?.code,
    );

    // --- Database rules --------------------------------------------------
    const duplicate = await a.client
      .from("entries")
      .insert({ entry_date: TEST_DATE });
    check(
      "A second entry for the same day is rejected",
      duplicate.error?.code === "23505",
      duplicate.error?.code,
    );

    // --- Months, quarters, years (migration 0004) ------------------------
    const year = await a.client
      .from("entries")
      .insert({ period: "year", entry_date: `${TEST_DATE.slice(0, 4)}-01-01` })
      .select("id")
      .single();
    check("A creates a year entry", !year.error, year.error?.message);
    const bYear = await b.client
      .from("entries")
      .select("id")
      .eq("period", "year")
      .eq("user_id", a.userId);
    check(
      "B can't see A's year entry",
      bYear.data?.length === 0,
      bYear.error?.message,
    );

    // --- Moods (migration 0003) -----------------------------------------
    const mood = await a.client
      .from("daily_moods")
      .insert({ mood_date: TEST_DATE, mood: "calm" });
    check("A sets their mood", !mood.error, mood.error?.message);

    const bMood = await b.client
      .from("daily_moods")
      .select("mood")
      .eq("user_id", a.userId);
    check(
      "B can't see A's mood",
      bMood.data?.length === 0,
      bMood.error?.message,
    );

    const bMoodUpdate = await b.client
      .from("daily_moods")
      .update({ mood: "angry", shared: true })
      .eq("user_id", a.userId)
      .select("mood");
    check(
      "B changing A's mood changes nothing",
      bMoodUpdate.data?.length === 0,
      bMoodUpdate.error?.message,
    );

    const bMoodInsert = await b.client
      .from("daily_moods")
      .insert({ user_id: a.userId, mood_date: TEST_DATE, mood: "sad" });
    check(
      "B setting a mood as A is rejected",
      !!bMoodInsert.error,
      bMoodInsert.error?.code,
    );

    const ownMood = await a.client
      .from("daily_moods")
      .select("mood, shared")
      .eq("mood_date", TEST_DATE)
      .single();
    check(
      "A's mood is unchanged and not shared",
      ownMood.data?.mood === "calm" && ownMood.data?.shared === false,
      JSON.stringify(ownMood.data),
    );

    const freeText = await a.client
      .from("daily_moods")
      .update({ mood: "secretly I'm not ok" })
      .eq("mood_date", TEST_DATE);
    check(
      "A mood that isn't on the list is rejected",
      freeText.error?.code === "23514",
      freeText.error?.code,
    );

    const anon = await newClient().from("entries").select("id");
    check("Signed-out requests are refused", !!anon.error, anon.error?.code);
  } finally {
    await removeTestEntry(a.client);
    await removeTestEntry(b.client);
    await a.client.auth.signOut({ scope: "local" });
    await b.client.auth.signOut({ scope: "local" });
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
