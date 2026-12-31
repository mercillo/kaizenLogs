import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { DATE_ERROR } from "@/features/entries/validate-save";
import { MOODS, isMood } from "./moods";
import { validateMood } from "./validate-mood";

describe("the mood list", () => {
  test("matches the database's check (migration 0003)", () => {
    const sql = readFileSync("supabase/migrations/0003_moods.sql", "utf8");
    const check = sql.match(/check \(mood in \(([^)]*)\)\)/)?.[1] ?? "";
    const inDatabase = [...check.matchAll(/'([a-z]+)'/g)].map((m) => m[1]);
    expect(inDatabase).toEqual(MOODS.map((mood) => mood.id));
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
      validateMood({ date: "2026-12-18", mood: "calm" }, days, now),
    ).toEqual({ ok: true, date: "2026-12-18", mood: "calm", shared: false });
  });

  test("accepts null, which clears the mood", () => {
    expect(validateMood({ date: "2026-12-18", mood: null }, days, now).ok).toBe(
      true,
    );
  });

  test.each([
    ["free text", "I feel great today"],
    ["a missing mood", undefined],
    ["a number", 3],
  ])("rejects %s", (_label, mood) => {
    expect(validateMood({ date: "2026-12-18", mood }, days, now).ok).toBe(
      false,
    );
  });

  test.each(["2026-12-19", "2026-11-30", "not-a-date", 20261218])(
    "rejects the date %j",
    (date) => {
      expect(validateMood({ date, mood: "calm" }, days, now)).toEqual({
        ok: false,
        error: DATE_ERROR,
      });
    },
  );
});

describe("validateMood: sharing", () => {
  const now = new Date("2026-12-19T07:30:00Z");
  const days = { timeZone: "America/Los_Angeles", startDate: "2026-12-01" };
  const base = { date: "2026-12-18", mood: "calm" };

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
      validateMood({ ...base, mood: null, shared: true }, days, now),
    ).toMatchObject({ mood: null, shared: false });
  });
  test.each(["yes", 1, null])("rejects shared = %j", (shared) => {
    expect(validateMood({ ...base, shared }, days, now).ok).toBe(false);
  });
});
