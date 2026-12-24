// Proves the write limits from migration 0002 hold when someone skips the app
// and calls Supabase's API directly, as test account A. Cleans up after itself.
//
// Run: npm run limits-check
// Needs in .env.local: RLS_A_EMAIL, RLS_A_PASSWORD (same as rls-check)
// Note: the last check uses up A's saves for the current minute, so wait a
// minute before running save-check.

import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } },
);

const utcDate = (daysFromToday: number) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysFromToday);
  return date.toISOString().slice(0, 10);
};
const TODAY = utcDate(0);

let failures = 0;
function check(label: string, passed: boolean, detail = "") {
  if (!passed) failures++;
  console.log(
    `${passed ? "PASS" : "FAIL"}  ${label}${detail ? `  (${detail})` : ""}`,
  );
}

async function insertEntry(date: string) {
  return supabase.from("entries").insert({ entry_date: date }).select("id");
}

async function cleanup() {
  await supabase.from("daily_moods").delete().eq("mood_date", "2000-01-01");
  // Year and month entries this check may have made.
  await supabase.from("entries").delete().neq("period", "day");
  await supabase
    .from("entries")
    .delete()
    .in("entry_date", [TODAY, utcDate(1), utcDate(2), "2000-01-01"]);
}

async function main() {
  const { error } = await supabase.auth.signInWithPassword({
    email: process.env.RLS_A_EMAIL ?? "",
    password: process.env.RLS_A_PASSWORD ?? "",
  });
  if (error) throw new Error(`Couldn't sign in as A: ${error.message}`);

  await cleanup();
  try {
    // 1. Dates
    const old = await insertEntry("2000-01-01");
    check(
      "An entry from before the account existed is refused",
      old.error?.code === "23514",
      old.error?.code ?? "saved",
    );
    const future = await insertEntry(utcDate(2));
    check(
      "An entry two days in the future is refused",
      future.error?.code === "23514",
      future.error?.code ?? "saved",
    );
    const today = await insertEntry(TODAY);
    check("Today is allowed", !today.error, today.error?.code);
    const entryId = today.data?.[0]?.id as string;

    // Months, quarters and years (migration 0004): from the one you joined
    // in up to the next one, dated their first day.
    const thisYear = Number(TODAY.slice(0, 4));
    const yearEntry = (year: number) =>
      supabase
        .from("entries")
        .insert({ period: "year", entry_date: `${year}-01-01` });
    const lastYear = await yearEntry(thisYear - 1);
    check(
      "A year before the account existed is refused",
      lastYear.error?.code === "23514",
      lastYear.error?.code ?? "saved",
    );
    const nextYear = await yearEntry(thisYear + 1);
    check(
      "Next year is allowed (plan ahead)",
      !nextYear.error,
      nextYear.error?.code,
    );
    const yearAfter = await yearEntry(thisYear + 2);
    check(
      "The year after next is refused",
      yearAfter.error?.code === "23514",
      yearAfter.error?.code ?? "saved",
    );
    const midMonth = await supabase
      .from("entries")
      .insert({ period: "month", entry_date: `${TODAY.slice(0, 7)}-15` });
    check(
      "A month entry not dated the 1st is refused",
      midMonth.error?.code === "23514",
      midMonth.error?.code ?? "saved",
    );

    const oldMood = await supabase
      .from("daily_moods")
      .insert({ mood_date: "2000-01-01", mood: "calm" });
    check(
      "A mood from before the account existed is refused",
      oldMood.error?.code === "23514",
      oldMood.error?.code ?? "saved",
    );

    // 2. Sections per day: 20 made-up types fit, the 21st doesn't.
    const types = Array.from(
      { length: 21 },
      (_, i) => `limit_${String.fromCharCode(97 + i)}`,
    );
    const many = await supabase
      .from("entry_blocks")
      .insert(
        types
          .slice(0, 20)
          .map((type) => ({ entry_id: entryId, type, data: {} })),
      );
    check("20 sections on one day are allowed", !many.error, many.error?.code);
    const extra = await supabase
      .from("entry_blocks")
      .insert({ entry_id: entryId, type: types[20], data: {} });
    check(
      "A 21st section is refused",
      extra.error?.code === "23514",
      extra.error?.code ?? "saved",
    );

    // 3. Rate limit: keep re-saving one section until refused.
    let writes = 0;
    let refusal: string | undefined;
    for (; writes < 200; writes++) {
      const { error } = await supabase
        .from("entry_blocks")
        .update({ data: { n: writes } })
        .eq("entry_id", entryId)
        .eq("type", types[0]);
      if (error) {
        refusal = error.code;
        break;
      }
    }
    check(
      "Writing very fast is refused within the minute's limit (120)",
      refusal === "KL429" && writes <= 120,
      `refused after ${writes} more writes: ${refusal ?? "never"}`,
    );
  } finally {
    // Deleting isn't rate limited, so cleanup still works.
    await cleanup();
    const left = await supabase
      .from("entries")
      .select("id")
      .in("entry_date", [TODAY, utcDate(1), utcDate(2), "2000-01-01"]);
    check("Cleanup leaves nothing behind", left.data?.length === 0);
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
