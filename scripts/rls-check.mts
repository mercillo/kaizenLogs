// Proves Row Level Security keeps users apart, against the real dev database.
//
// Signs in as three test accounts with the publishable key, exactly like the
// app does: B tries to read, change and delete A's rows; A and B become
// friends; C is a stranger (and, for one check, a pending request).
// Uses today's date (UTC) and cleans up after itself.
//
// Run: npm run rls-check
// Needs in .env.local (never commit these):
//   RLS_A_EMAIL, RLS_A_PASSWORD, RLS_B_EMAIL, RLS_B_PASSWORD,
//   RLS_C_EMAIL, RLS_C_PASSWORD

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Today in UTC: the database only accepts entries from the day the account
// was created onwards (migration 0002), so a fixed old date won't do.
const TEST_DATE = new Date().toISOString().slice(0, 10);

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const accounts = {
  A: [process.env.RLS_A_EMAIL, process.env.RLS_A_PASSWORD],
  B: [process.env.RLS_B_EMAIL, process.env.RLS_B_PASSWORD],
  C: [process.env.RLS_C_EMAIL, process.env.RLS_C_PASSWORD],
} as const;

let failures = 0;
function check(label: string, passed: boolean, detail = "") {
  if (!passed) failures++;
  console.log(
    `${passed ? "PASS" : "FAIL"}  ${label}${detail ? `  (${detail})` : ""}`,
  );
}

// A friend-request check whose account ran out of today's 20 attempts
// can't say anything: report it as skipped, not failed.
function checkSend(label: string, result: string, passed: boolean) {
  if (result.includes("limit_day")) {
    console.log(
      `SKIP  ${label}  (hit today's request limit; resets midnight UTC)`,
    );
  } else {
    check(label, passed, result);
  }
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
    RLS_C_EMAIL: accounts.C[0],
    RLS_C_PASSWORD: accounts.C[1],
  })
    .filter(([, value]) => !value)
    .map(([name]) => name);
  if (missing.length) {
    console.error(`Missing in .env.local: ${missing.join(", ")}`);
    process.exit(2);
  }

  const a = await signIn("A");
  const b = await signIn("B");
  const c = await signIn("C");
  if (new Set([a.userId, b.userId, c.userId]).size !== 3) {
    throw new Error("A, B and C must be three different accounts.");
  }

  // Start clean in case an earlier run stopped halfway.
  await removeTestEntry(a.client);
  await removeTestEntry(b.client);
  await removeTestEntry(c.client);
  await c.client.from("connections").delete().neq("id", crypto.randomUUID());
  // A's moods this run adds for the streak check (removed in finally).
  const addedStreakDays: string[] = [];
  // C's requests this run that weren't refused (for the daily-limit check).
  let cAccepted = 0;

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

    // Profiles (migration 0005). The test accounts keep these usernames,
    // so later checks (friends) can use them.
    for (const [who, username] of [
      [a, "rls_test_a"],
      [b, "rls_test_b"],
    ] as const) {
      const saved = await who.client
        .from("profiles")
        .upsert(
          { user_id: who.userId, username, display_name: "RLS test" },
          { onConflict: "user_id" },
        );
      check(`${username} saves their profile`, !saved.error, saved.error?.code);
    }
    // C only needs some profile to send requests. Created once and never
    // renamed here, so a browser test can rename C (and lock its username
    // for 30 days) without breaking later runs.
    const cProfile = await c.client
      .from("profiles")
      .upsert(
        {
          user_id: c.userId,
          username: "rls_test_c",
          display_name: "RLS test C",
        },
        { onConflict: "user_id", ignoreDuplicates: true },
      );
    check("C has a profile", !cProfile.error, cProfile.error?.code);

    const listed = await b.client.from("profiles").select("username");
    check(
      "B listing profiles sees only their own",
      listed.data?.length === 1 && listed.data[0].username === "rls_test_b",
      JSON.stringify(listed.data),
    );

    const renameA = await b.client
      .from("profiles")
      .update({ display_name: "Hacked" })
      .eq("user_id", a.userId)
      .select("user_id");
    check(
      "B changing A's profile changes nothing",
      !renameA.error && renameA.data?.length === 0,
      renameA.error?.code,
    );

    const asA = await b.client
      .from("profiles")
      .insert({ user_id: a.userId, username: "rls_fake", display_name: "x" });
    check(
      "B creating a profile as A is rejected",
      asA.error?.code === "42501" || asA.error?.code === "23505",
      asA.error?.code,
    );

    const taken = await b.client
      .from("profiles")
      .update({ username: "rls_test_a" })
      .eq("user_id", b.userId);
    check(
      "B can't take A's username",
      taken.error?.code === "23505",
      taken.error?.code,
    );

    for (const [label, change] of [
      ["Capital letters", { username: "RLS_Test_B" }],
      ["A reserved username", { username: "admin" }],
      ["A display name with a new line", { display_name: "RLS\ntest" }],
    ] as const) {
      const bad = await b.client
        .from("profiles")
        .update(change)
        .eq("user_id", b.userId);
      check(
        `${label} is rejected by the database`,
        bad.error?.code === "23514",
        bad.error?.code,
      );
    }

    // Migration 0006: username_changed_at is set only by the database.
    const forged = await b.client
      .from("profiles")
      .update({ display_name: "RLS test", username_changed_at: "2000-01-01" })
      .eq("user_id", b.userId)
      .select("username_changed_at")
      .single();
    check(
      "Nobody can set when their username last changed",
      !forged.error &&
        forged.data?.username_changed_at !== "2000-01-01T00:00:00+00:00",
      forged.error?.code ?? String(forged.data?.username_changed_at),
    );

    // Friends (migration 0007). Start clean: A's only connections are tests.
    await a.client.from("connections").delete().neq("id", crypto.randomUUID());
    const send = async (who: typeof a, username: string) => {
      const { data, error } = await who.client.rpc("send_friend_request", {
        target_username: username,
      });
      return error ? `error ${error.code}` : String(data);
    };
    // Each attempt counts toward 20 a day, so A makes 5 per run.
    const selfResult = await send(a, "rls_test_a");
    if (selfResult === "limit_day") {
      console.log(
        "SKIP  friend checks: A hit today's 20-request limit (resets at midnight UTC)",
      );
    } else {
      check(
        "Requesting yourself is refused",
        selfResult === "self",
        selfResult,
      );
      const missing = await send(a, "no_such_user_zz");
      check(
        "An unknown username says not_found",
        missing === "not_found",
        missing,
      );
      const sent = await send(a, "rls_test_b");
      check("A sends B a request", sent === "sent", sent);
      const again = await send(a, "rls_test_b");
      checkSend(
        "Sending it twice says already_sent",
        again,
        again === "already_sent",
      );

      const seen = await b.client
        .from("connections")
        .select("id, status, requester_id");
      const request = seen.data?.[0];
      check(
        "B sees A's request, pending",
        seen.data?.length === 1 &&
          request?.status === "pending" &&
          request.requester_id === a.userId,
        JSON.stringify(seen.data),
      );
      const requestId = request?.id as string;

      const ownAccept = await a.client.rpc("accept_friend_request", {
        request_id: requestId,
      });
      check(
        "A can't accept their own request",
        ownAccept.data === false,
        String(ownAccept.data ?? ownAccept.error?.code),
      );
      const forcedInsert = await b.client
        .from("connections")
        .insert({ requester_id: b.userId, addressee_id: a.userId });
      check(
        "Nobody can create a connection directly",
        !!forcedInsert.error,
        forcedInsert.error?.code,
      );
      const forcedUpdate = await b.client
        .from("connections")
        .update({ status: "accepted" })
        .eq("id", requestId)
        .select("id");
      check(
        "Nobody can accept by editing the row directly",
        !!forcedUpdate.error || forcedUpdate.data?.length === 0,
        forcedUpdate.error?.code,
      );
      const asker = await b.client
        .from("profiles")
        .select("username")
        .eq("user_id", a.userId);
      check(
        "B can see who's asking (A's profile)",
        asker.data?.[0]?.username === "rls_test_a",
        JSON.stringify(asker.data),
      );

      const accepted = await b.client.rpc("accept_friend_request", {
        request_id: requestId,
      });
      check("B accepts", accepted.data === true, String(accepted.data));
      const friendsNow = await a.client
        .from("connections")
        .select("status")
        .eq("id", requestId)
        .single();
      check(
        "A sees them as friends",
        friendsNow.data?.status === "accepted",
        friendsNow.data?.status,
      );
      const already = await send(b, "rls_test_a");
      checkSend(
        "Asking a friend again says already_friends",
        already,
        already === "already_friends",
      );

      // Mood sharing (migration 0008). A's test mood from above is unshared.
      const bSeesMood = () =>
        b.client.from("daily_moods").select("mood").eq("user_id", a.userId);
      const unshared = await bSeesMood();
      check(
        "A friend can't see an unshared mood",
        unshared.data?.length === 0,
        JSON.stringify(unshared.data),
      );
      await a.client
        .from("daily_moods")
        .update({ shared: true })
        .eq("mood_date", TEST_DATE);
      const shared = await bSeesMood();
      check(
        "A friend sees a shared mood",
        shared.data?.length === 1 && shared.data[0].mood === "calm",
        JSON.stringify(shared.data),
      );
      const bEdits = await b.client
        .from("daily_moods")
        .update({ mood: "angry" })
        .eq("user_id", a.userId)
        .select("mood");
      check(
        "A friend can't change your shared mood",
        !bEdits.error && bEdits.data?.length === 0,
        bEdits.error?.code,
      );

      // --- C, a stranger (6.5). A and B are friends; A's mood is shared. ---
      const cProfiles = await c.client
        .from("profiles")
        .select("user_id")
        .in("user_id", [a.userId, b.userId]);
      const cMoods = await c.client
        .from("daily_moods")
        .select("mood")
        .in("user_id", [a.userId, b.userId]);
      const cConnections = await c.client.from("connections").select("id");
      const cStreaks = await c.client.rpc("friend_streaks");
      check(
        "A stranger sees no profile, mood, connection or streak",
        cProfiles.data?.length === 0 &&
          cMoods.data?.length === 0 &&
          cConnections.data?.length === 0 &&
          cStreaks.data?.length === 0,
        [cProfiles, cMoods, cConnections, cStreaks]
          .map((r) => r.error?.code ?? r.data?.length)
          .join(", "),
      );

      // Journal tables stay private even between friends.
      for (const [who, label] of [
        [b, "A friend"],
        [c, "A stranger"],
      ] as const) {
        const entries = await who.client
          .from("entries")
          .select("id")
          .eq("user_id", a.userId);
        const blocks = await who.client
          .from("entry_blocks")
          .select("id")
          .eq("user_id", a.userId);
        check(
          `${label} can't read A's entries or sections`,
          entries.data?.length === 0 && blocks.data?.length === 0,
          `${entries.data?.length ?? entries.error?.code} entries, ${blocks.data?.length ?? blocks.error?.code} sections`,
        );
      }

      // friend_streaks() (0008). A's streak needs two days in A's own time
      // zone: add moods (unshared; they still count) where A has none.
      const { data: aZone } = await a.client
        .from("user_settings")
        .select("time_zone, share_streak")
        .eq("user_id", a.userId)
        .maybeSingle();
      if (!aZone) {
        console.log(
          "SKIP  streak checks: A has no settings (open the app as A once)",
        );
      } else {
        const aToday = new Intl.DateTimeFormat("en-CA", {
          timeZone: aZone.time_zone,
        }).format(new Date());
        const aYesterday = new Date(`${aToday}T00:00:00Z`);
        aYesterday.setUTCDate(aYesterday.getUTCDate() - 1);
        const streakDays = [aToday, aYesterday.toISOString().slice(0, 10)];
        const { data: had } = await a.client
          .from("daily_moods")
          .select("mood_date")
          .eq("user_id", a.userId)
          .in("mood_date", streakDays);
        for (const day of streakDays) {
          if (had?.some((m) => m.mood_date === day)) continue;
          const added = await a.client
            .from("daily_moods")
            .insert({ mood_date: day, mood: "happy" });
          if (!added.error) addedStreakDays.push(day);
        }
        await a.client
          .from("user_settings")
          .update({ share_streak: true })
          .eq("user_id", a.userId);
        const streaks = await b.client.rpc("friend_streaks");
        const row = streaks.data?.[0];
        check(
          "A friend gets A's streak, and only the number",
          streaks.data?.length === 1 &&
            row.user_id === a.userId &&
            row.streak >= 2 &&
            Object.keys(row).sort().join() === "streak,user_id",
          JSON.stringify(streaks.data ?? streaks.error?.code),
        );
        const strangerStreak = await c.client.rpc("friend_streaks");
        check(
          "A stranger gets no streaks",
          strangerStreak.data?.length === 0,
          JSON.stringify(strangerStreak.data ?? strangerStreak.error?.code),
        );
        await a.client
          .from("user_settings")
          .update({ share_streak: false })
          .eq("user_id", a.userId);
        const off = await b.client.rpc("friend_streaks");
        check(
          "With streak sharing off, friends get nothing",
          off.data?.length === 0,
          JSON.stringify(off.data ?? off.error?.code),
        );
        await a.client
          .from("user_settings")
          .update({ share_streak: aZone.share_streak })
          .eq("user_id", a.userId);
      }

      // A pending request (C asks A) shows names, but no mood or streak,
      // either way. C shares a mood so A has something to not see.
      const cAsks = await send(c, "rls_test_a");
      if (cAsks === "limit_day") {
        console.log("SKIP  pending checks: C hit today's request limit");
      } else {
        cAccepted++;
        check("C (a stranger) sends A a request", cAsks === "sent", cAsks);
        await c.client
          .from("daily_moods")
          .insert({ mood_date: TEST_DATE, mood: "calm", shared: true });
        const cSeesA = await c.client
          .from("daily_moods")
          .select("mood")
          .eq("user_id", a.userId);
        const aSeesC = await a.client
          .from("daily_moods")
          .select("mood")
          .eq("user_id", c.userId);
        const pendingStreaks = await c.client.rpc("friend_streaks");
        check(
          "A pending request shows no mood or streak, either way",
          cSeesA.data?.length === 0 &&
            aSeesC.data?.length === 0 &&
            pendingStreaks.data?.length === 0,
          `${cSeesA.data?.length}, ${aSeesC.data?.length}, ${pendingStreaks.data?.length}`,
        );
        await c.client
          .from("connections")
          .delete()
          .neq("id", crypto.randomUUID());
      }

      await a.client.from("connections").delete().eq("id", requestId);
      const gone = await b.client.from("connections").select("id");
      const hidden = await b.client
        .from("profiles")
        .select("username")
        .eq("user_id", a.userId);
      check(
        "After A removes B, B loses the row and A's profile",
        gone.data?.length === 0 && hidden.data?.length === 0,
        `${gone.data?.length} rows, ${hidden.data?.length} profiles`,
      );

      const afterRemoval = await bSeesMood();
      check(
        "After removing, a shared mood is hidden straight away",
        afterRemoval.data?.length === 0,
        JSON.stringify(afterRemoval.data),
      );

      const bAsks = await send(b, "rls_test_a");
      const aAsksBack = await send(a, "rls_test_b");
      checkSend(
        "Asking back someone who asked you accepts it",
        `${bAsks}, ${aAsksBack}`,
        bAsks === "sent" && aAsksBack === "accepted",
      );
      await a.client
        .from("connections")
        .delete()
        .neq("id", crypto.randomUUID());
    }
    // The daily request limit (0007): 20 attempts a day, so the 21st is
    // refused. Uses C's attempts, which this run has no other use for now.
    // Each run spends all of C's attempts for the day (resets midnight UTC).
    const results: string[] = [];
    for (let i = 0; i < 21; i++) {
      const { data, error } = await c.client.rpc("send_friend_request", {
        target_username: "no_such_user_zz",
      });
      const result = error ? `error ${error.code}` : String(data);
      results.push(result);
      if (result === "limit_day") break;
    }
    const firstRefused = results.indexOf("limit_day");
    const realAfter = await c.client.rpc("send_friend_request", {
      target_username: "rls_test_b",
    });
    check(
      "Once the daily limit is hit, even a real request is refused",
      firstRefused >= 0 && realAfter.data === "limit_day",
      `${results.length} tries, then ${realAfter.data ?? realAfter.error?.code}`,
    );
    // The script can't read the counter, so it counts what went through this
    // run: exactly 20 then a refusal means the 21st was refused. Fewer means
    // C already used some today; more would be a bug.
    cAccepted += Math.max(firstRefused, 0);
    if (cAccepted >= 20) {
      check(
        "The 21st request attempt in a day is the first refused",
        cAccepted === 20,
        `${cAccepted} went through first`,
      );
    } else {
      console.log(
        "SKIP  exact 21st-attempt check: C already made requests today (run again tomorrow for it)",
      );
    }

    const anonSend = await newClient().rpc("send_friend_request", {
      target_username: "rls_test_a",
    });
    check(
      "Signed-out people can't send requests",
      !!anonSend.error,
      anonSend.error?.code,
    );

    const anon = await newClient().from("entries").select("id");
    check("Signed-out requests are refused", !!anon.error, anon.error?.code);
  } finally {
    await removeTestEntry(a.client);
    await removeTestEntry(b.client);
    await removeTestEntry(c.client);
    if (addedStreakDays.length) {
      await a.client
        .from("daily_moods")
        .delete()
        .eq("user_id", a.userId)
        .in("mood_date", addedStreakDays);
    }
    await c.client.from("connections").delete().neq("id", crypto.randomUUID());
    await c.client.auth.signOut({ scope: "local" });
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
