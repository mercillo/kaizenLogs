import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import {
  DEFAULT_MODULES,
  ITEM_MAX_LENGTH,
  isModuleType,
  modules,
  parseBlock,
} from "./registry";

const long = (n: number) => "a".repeat(n);

describe("each module accepts valid data", () => {
  test.each([
    [
      "priority",
      [
        { text: "Ship Phase 3", done: false },
        { text: "Walk", done: true },
      ],
    ],
    ["grateful", ["coffee", "a quiet morning", ""]],
    ["affirmation", "I finish what I start."],
    ["highlights", ["merged the PR"]],
    ["learned", "RLS policies run per row."],
    ["lesson", "Small steps add up."],
  ])("%s", (type, data) => {
    expect(parseBlock(type, data).ok).toBe(true);
  });

  test.each(DEFAULT_MODULES)("%s accepts its empty value", (type) => {
    expect(parseBlock(type, modules[type].empty).ok).toBe(true);
  });

  test("trims text", () => {
    expect(parseBlock("grateful", ["  coffee  "])).toEqual({
      ok: true,
      type: "grateful",
      data: ["coffee"],
    });
  });
});

describe("rejects bad data", () => {
  test.each(["priority", "grateful", "highlights"] as const)(
    "%s: a 4th item",
    (type) => {
      const item = type === "priority" ? { text: "x", done: false } : "x";
      expect(parseBlock(type, [item, item, item, item]).ok).toBe(false);
    },
  );

  test("list item over the length limit", () => {
    expect(parseBlock("grateful", [long(ITEM_MAX_LENGTH + 1)]).ok).toBe(false);
  });

  test.each([
    ["affirmation", 300],
    ["learned", 1000],
    ["lesson", 2000],
  ] as const)("%s over %i characters", (type, max) => {
    expect(parseBlock(type, long(max)).ok).toBe(true);
    expect(parseBlock(type, long(max + 1)).ok).toBe(false);
  });

  test.each([
    ["grateful", "not a list"],
    ["grateful", [1, 2]],
    ["affirmation", ["a list"]],
    ["lesson", null],
    ["priority", ["just text"]],
  ])("%s with the wrong type: %j", (type, data) => {
    expect(parseBlock(type, data).ok).toBe(false);
  });

  test.each(["mood", "", "__proto__", "constructor", null, 42])(
    "unknown module type %j",
    (type) => {
      expect(isModuleType(type)).toBe(false);
      expect(parseBlock(type, "x")).toEqual({
        ok: false,
        error: "Unknown section.",
      });
    },
  );
});

describe("priority items", () => {
  test.each([
    { text: "x" },
    { text: "x", done: "yes" },
    { text: "x", done: 1 },
  ])("require done to be a boolean: %j", (item) => {
    expect(parseBlock("priority", [item]).ok).toBe(false);
  });

  test("reject extra fields", () => {
    expect(
      parseBlock("priority", [{ text: "x", done: true, extra: 1 }]).ok,
    ).toBe(false);
  });
});

describe("registry", () => {
  test("module keys fit the database's type format", () => {
    for (const type of DEFAULT_MODULES) {
      expect(type).toMatch(/^[a-z][a-z_]{0,31}$/);
    }
  });

  test("default modules match user_settings.modules in the migration", () => {
    const sql = readFileSync("supabase/migrations/0001_init.sql", "utf8");
    const match = sql.match(/default array\[([^\]]*)\]/);
    const fromSql = match?.[1]
      .match(/'([a-z_]+)'/g)
      ?.map((s) => s.slice(1, -1));
    expect(fromSql).toEqual(DEFAULT_MODULES);
  });
});

describe("module definitions", () => {
  test.each(DEFAULT_MODULES)(
    "%s has an input kind and a positive limit",
    (type) => {
      expect(["checklist", "list", "text"]).toContain(modules[type].input);
      expect(modules[type].maxLength).toBeGreaterThan(0);
    },
  );

  test.each(DEFAULT_MODULES)("%s's schema enforces its maxLength", (type) => {
    const { input, maxLength } = modules[type];
    const tooLong = "a".repeat(maxLength + 1);
    const data =
      input === "checklist"
        ? [{ text: tooLong, done: false }]
        : input === "list"
          ? [tooLong]
          : tooLong;
    expect(parseBlock(type, data).ok).toBe(false);
  });
});
