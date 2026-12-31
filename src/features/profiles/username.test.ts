import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import {
  RESERVED_USERNAMES,
  USERNAME_CHANGE_DAYS,
  USERNAME_PATTERN,
  displayNameSchema,
  nextUsernameChange,
  normalizeUsername,
  usernameSchema,
} from "./username";

const sql = readFileSync("supabase/migrations/0005_profiles.sql", "utf8");

describe("matches the database (migration 0005)", () => {
  test("same username pattern", () => {
    expect(sql).toContain(`check (username ~ '${USERNAME_PATTERN.source}')`);
  });

  test("same reserved names", () => {
    const list = sql.match(/check \(username not in \(([^)]*)\)\)/)?.[1] ?? "";
    const inDatabase = [...list.matchAll(/'([a-z0-9_]+)'/g)].map((m) => m[1]);
    expect(inDatabase).toEqual([...RESERVED_USERNAMES]);
  });

  test("reserved names are sorted and would otherwise be valid", () => {
    expect([...RESERVED_USERNAMES]).toEqual([...RESERVED_USERNAMES].sort());
    for (const name of RESERVED_USERNAMES) {
      expect(USERNAME_PATTERN.test(name)).toBe(true);
    }
  });
});

describe("usernames", () => {
  test.each([
    ["sam", "sam"],
    ["Sam_99", "sam_99"],
    ["  @Marky ", "marky"],
    ["abc", "abc"],
    ["a".repeat(20), "a".repeat(20)],
  ])("%j is accepted as %j", (input, expected) => {
    expect(usernameSchema.parse(input)).toBe(expected);
  });

  test.each([
    ["too short", "ab"],
    ["too long", "a".repeat(21)],
    ["a space", "sam smith"],
    ["a dash", "sam-smith"],
    ["a dot", "sam.smith"],
    ["an accent", "josé"],
    ["an emoji", "sam😀"],
    ["empty", ""],
    ["reserved", "admin"],
    ["reserved in capitals", "ADMIN"],
    ["reserved with @", "@support"],
  ])("rejects %s", (_label, input) => {
    expect(usernameSchema.safeParse(input).success).toBe(false);
  });

  test("letter case never makes two usernames different", () => {
    expect(normalizeUsername("SaM")).toBe(normalizeUsername("sam"));
  });
});

describe("display names", () => {
  test.each([
    ["Sam", "Sam"],
    ["  Marky   Ercillo ", "Marky Ercillo"],
    ["José 🌙", "José 🌙"],
    ["a".repeat(40), "a".repeat(40)],
  ])("%j is accepted as %j", (input, expected) => {
    expect(displayNameSchema.parse(input)).toBe(expected);
  });

  test.each([
    ["empty", ""],
    ["only spaces", "   "],
    ["too long", "a".repeat(41)],
    ["a control character", "Sam\u0000"],
  ])("rejects %s", (_label, input) => {
    expect(displayNameSchema.safeParse(input).success).toBe(false);
  });

  test("new lines become spaces", () => {
    expect(displayNameSchema.parse("Sam\nSmith")).toBe("Sam Smith");
  });
});

describe("nextUsernameChange", () => {
  const now = new Date("2027-01-31T12:00:00Z");
  test("never changed: you can change it now", () => {
    expect(nextUsernameChange(null, now)).toBeNull();
  });
  test("changed 10 days ago: wait until 30 days after", () => {
    expect(nextUsernameChange("2027-01-21T12:00:00Z", now)?.toISOString()).toBe(
      "2027-02-20T12:00:00.000Z",
    );
  });
  test("changed 30 or more days ago: you can change it now", () => {
    expect(nextUsernameChange("2027-01-01T12:00:00Z", now)).toBeNull();
    expect(nextUsernameChange("2026-06-01T00:00:00Z", now)).toBeNull();
  });
  test("matches the database's 30 days (migration 0006)", () => {
    const sql0006 = readFileSync(
      "supabase/migrations/0006_username_changes.sql",
      "utf8",
    );
    expect(sql0006).toContain(`interval '${USERNAME_CHANGE_DAYS} days'`);
  });
});
