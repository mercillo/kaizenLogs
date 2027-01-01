import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { DATE_ERROR } from "@/features/entries/validate-save";
import {
  CUSTOM,
  EMOJI_CHOICES,
  MOODS,
  cleanCustomLabel,
  describeFeeling,
  feelingColumns,
  feelingWord,
  isEmoji,
  isMood,
  toFeeling,
} from "./moods";
import { validateMood } from "./validate-mood";

describe("the mood list", () => {
  test("matches the database's check (migration 0010), plus custom", () => {
    const sql = readFileSync("supabase/migrations/0010_more_moods.sql", "utf8");
    const check = sql.match(/check \(mood in \(([^)]*)\)\)/)?.[1] ?? "";
    const inDatabase = [...check.matchAll(/'([a-z]+)'/g)].map((m) => m[1]);
    expect(inDatabase).toEqual([...MOODS.map((mood) => mood.id), CUSTOM]);
  });

  test("sick is a mood", () => {
    expect(isMood("sick")).toBe(true);
  });

  test("ids are unique", () => {
    const ids = MOODS.map((mood) => mood.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test.each(["happy", "angry"])("%s is a mood", (id) => {
    expect(isMood(id)).toBe(true);
  });

  test.each(["ecstatic", "Happy", "", null, 1, "constructor"])(
    "%j is not",
    (value) => {
      expect(isMood(value)).toBe(false);
    },
  );
});

describe("validateMood", () => {
  const now = new Date("2026-12-19T07:30:00Z"); // Dec 18, 11:30 pm in LA
  const days = { timeZone: "America/Los_Angeles", startDate: "2026-12-01" };

  test("accepts a mood for today", () => {
    expect(
      validateMood(
        { date: "2026-12-18", feeling: { mood: "calm" } },
        days,
        now,
      ),
    ).toEqual({
      ok: true,
      date: "2026-12-18",
      feeling: { mood: "calm" },
      shared: false,
    });
  });

  test("accepts null, which clears the mood", () => {
    expect(
      validateMood({ date: "2026-12-18", feeling: null }, days, now).ok,
    ).toBe(true);
  });

  test.each([
    ["free text", "I feel great today"],
    ["a missing mood", undefined],
    ["a number", 3],
    ["an unknown mood", { mood: "ecstatic" }],
    ["custom without an emoji", { mood: "custom", label: "proud" }],
    ["custom without a word", { mood: "custom", emoji: "🦁" }],
    [
      "a long custom word",
      { mood: "custom", label: "a".repeat(25), emoji: "🦁" },
    ],
    ["letters as the emoji", { mood: "custom", label: "proud", emoji: "ab" }],
  ])("rejects %s", (_label, feeling) => {
    expect(validateMood({ date: "2026-12-18", feeling }, days, now).ok).toBe(
      false,
    );
  });

  test("accepts your own feeling, cleaned up", () => {
    expect(
      validateMood(
        {
          date: "2026-12-18",
          feeling: { mood: "custom", label: "  so   proud ", emoji: "🦁" },
        },
        days,
        now,
      ),
    ).toMatchObject({
      ok: true,
      feeling: { mood: "custom", label: "so proud", emoji: "🦁" },
    });
  });

  test.each(["2026-12-19", "2026-11-30", "not-a-date", 20261218])(
    "rejects the date %j",
    (date) => {
      expect(
        validateMood({ date, feeling: { mood: "calm" } }, days, now),
      ).toEqual({
        ok: false,
        error: DATE_ERROR,
      });
    },
  );
});

describe("validateMood: sharing", () => {
  const now = new Date("2026-12-19T07:30:00Z");
  const days = { timeZone: "America/Los_Angeles", startDate: "2026-12-01" };
  const base = { date: "2026-12-18", feeling: { mood: "calm" } };

  test("not shared unless asked", () => {
    expect(validateMood(base, days, now)).toMatchObject({ shared: false });
  });
  test("shared when asked", () => {
    expect(validateMood({ ...base, shared: true }, days, now)).toMatchObject({
      shared: true,
    });
  });
  test("a cleared mood is never shared", () => {
    expect(
      validateMood({ ...base, feeling: null, shared: true }, days, now),
    ).toMatchObject({ feeling: null, shared: false });
  });
  test.each(["yes", 1, null])("rejects shared = %j", (shared) => {
    expect(validateMood({ ...base, shared }, days, now).ok).toBe(false);
  });
});

describe("custom feelings", () => {
  test.each([
    ["proud", "proud"],
    ["  so   proud ", "so proud"],
    ["Homesick", "Homesick"],
    ["très fatigué", "très fatigué"],
    ["a".repeat(24), "a".repeat(24)],
  ])("the word %j is kept as %j", (raw, clean) => {
    expect(cleanCustomLabel(raw)).toBe(clean);
  });

  test.each(["", "   ", "a".repeat(25), "100", "🙂", "ok\u0007", null, 5])(
    "the word %j is refused",
    (raw) => {
      expect(cleanCustomLabel(raw)).toBeNull();
    },
  );

  test("line breaks become spaces", () => {
    expect(cleanCustomLabel("proud\nof me")).toBe("proud of me");
  });

  test.each(["🦁", "🌧️", "👍🏽", "👨‍👩‍👧‍👦", "🇯🇵", "❤️", ...EMOJI_CHOICES])(
    "%s is an emoji",
    (emoji) => {
      expect(isEmoji(emoji)).toBe(true);
    },
  );

  test.each(["", "a", "🦁🦁", "🦁 ", "1️⃣", ":)", "ab", null])(
    "%j is not one emoji",
    (emoji) => {
      expect(isEmoji(emoji)).toBe(false);
    },
  );

  test("reads back from the database columns", () => {
    const proud = { mood: CUSTOM, label: "proud", emoji: "🦁" } as const;
    const columns = feelingColumns(proud);
    expect(columns).toEqual({
      mood: "custom",
      custom_label: "proud",
      custom_emoji: "🦁",
    });
    expect(
      toFeeling(columns.mood, columns.custom_label, columns.custom_emoji),
    ).toEqual(proud);
    expect(feelingColumns({ mood: "sick" })).toEqual({
      mood: "sick",
      custom_label: null,
      custom_emoji: null,
    });
  });

  test("describes a feeling for sentences", () => {
    expect(describeFeeling({ mood: "sick" })).toEqual({
      emoji: "🤒",
      label: "Sick",
    });
    expect(feelingWord({ mood: "sick" })).toBe("sick");
    expect(feelingWord({ mood: CUSTOM, label: "Homesick", emoji: "🏠" })).toBe(
      "Homesick",
    );
  });
});
