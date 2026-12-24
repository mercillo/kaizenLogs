import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { ITEM_MAX_LENGTH } from "./kinds/shared";
import { DEFAULT_MODULES, isModuleType, modules, parseBlock } from "./registry";

const long = (n: number) => "a".repeat(n);

describe("each definition accepts valid data", () => {
  test.each([
    [
      "priority",
      {
        items: [
          { text: "Ship it", done: false },
          { text: "Walk", done: true },
        ],
      },
    ],
    ["grateful", { items: ["coffee", "a quiet morning"] }],
    ["affirmation", { text: "I finish what I start." }],
    ["highlights", { items: ["merged the PR"] }],
    ["learned", { text: "RLS policies run per row." }],
    [
      "lesson",
      { promptId: "g-02", prompt: "What made you smile today?", text: "Tea." },
    ],
  ])("%s", (type, data) => {
    expect(parseBlock(type, data)).toEqual({ ok: true, type, data });
  });

  test.each(DEFAULT_MODULES)("%s accepts its empty value", (type) => {
    expect(parseBlock(type, modules[type].empty).ok).toBe(true);
  });
});

describe("reflection (prompted)", () => {
  test("reads an answer saved before prompts as having no prompt", () => {
    expect(modules.lesson.read({ text: "Small steps add up." })).toEqual({
      promptId: null,
      prompt: null,
      text: "Small steps add up.",
    });
  });

  test("keeps a saved prompt even if it's no longer in the list", () => {
    const data = { promptId: "zz-99", prompt: "An old prompt?", text: "Yes." };
    expect(parseBlock("lesson", data)).toMatchObject({ ok: true, data });
  });

  test.each([
    ["a prompt over the length limit", { prompt: long(301), text: "" }],
    ["a numeric prompt id", { promptId: 7, text: "" }],
    ["an extra field", { text: "", mood: "happy" }],
  ])("rejects %s", (_label, data) => {
    expect(parseBlock("lesson", data).ok).toBe(false);
  });
});

describe("cleans up what it saves", () => {
  test("trims text", () => {
    expect(parseBlock("grateful", { items: ["  coffee  "] })).toEqual({
      ok: true,
      type: "grateful",
      data: { items: ["coffee"] },
    });
  });

  test("drops empty rows at the end of a list, keeps gaps in the middle", () => {
    expect(parseBlock("grateful", { items: ["", "tea", " "] })).toMatchObject({
      data: { items: ["", "tea"] },
    });
  });

  test("keeps an empty checklist row if it's ticked", () => {
    expect(
      parseBlock("priority", {
        items: [
          { text: "a", done: false },
          { text: "", done: true },
          { text: "", done: false },
        ],
      }),
    ).toMatchObject({
      data: {
        items: [
          { text: "a", done: false },
          { text: "", done: true },
        ],
      },
    });
  });
});

describe("rejects bad data", () => {
  test.each(["priority", "grateful", "highlights"] as const)(
    "%s: a 4th item",
    (type) => {
      const item = type === "priority" ? { text: "x", done: false } : "x";
      expect(parseBlock(type, { items: [item, item, item, item] }).ok).toBe(
        false,
      );
    },
  );

  test("list item over the length limit", () => {
    expect(
      parseBlock("grateful", { items: [long(ITEM_MAX_LENGTH + 1)] }).ok,
    ).toBe(false);
  });

  test.each([
    ["affirmation", 300],
    ["learned", 1000],
    ["lesson", 2000],
  ] as const)("%s over %i characters", (type, max) => {
    expect(parseBlock(type, { text: long(max) }).ok).toBe(true);
    expect(parseBlock(type, { text: long(max + 1) }).ok).toBe(false);
  });

  test.each([
    ["the old bare-list shape", "grateful", ["coffee"]],
    ["the old bare-string shape", "affirmation", "hello"],
    ["a list of numbers", "grateful", { items: [1, 2] }],
    ["a list where text is expected", "affirmation", { text: ["a"] }],
    ["null", "lesson", null],
    ["plain text in a checklist", "priority", { items: ["just text"] }],
    ["an extra field", "affirmation", { text: "hi", extra: 1 }],
  ])("%s", (_label, type, data) => {
    expect(parseBlock(type, data).ok).toBe(false);
  });

  test.each(["mood", "", "__proto__", "constructor", null, 42])(
    "unknown definition type %j",
    (type) => {
      expect(isModuleType(type)).toBe(false);
      expect(parseBlock(type, { text: "x" })).toEqual({
        ok: false,
        error: "Unknown section.",
      });
    },
  );
});

describe("checklist items", () => {
  test.each([
    { text: "x" },
    { text: "x", done: "yes" },
    { text: "x", done: 1 },
  ])("require done to be a boolean: %j", (item) => {
    expect(parseBlock("priority", { items: [item] }).ok).toBe(false);
  });

  test("reject extra fields", () => {
    expect(
      parseBlock("priority", { items: [{ text: "x", done: true, extra: 1 }] })
        .ok,
    ).toBe(false);
  });
});

describe("read", () => {
  test("returns saved data in shape", () => {
    expect(modules.grateful.read({ items: ["tea"] })).toEqual({
      items: ["tea"],
    });
  });

  test.each([undefined, null, ["old shape"], { items: "nope" }])(
    "falls back to empty for %j",
    (value) => {
      expect(modules.grateful.read(value)).toEqual({ items: [] });
    },
  );
});

describe("isEmpty", () => {
  test.each([
    ["priority", { items: [] }],
    ["grateful", { items: [] }],
    ["affirmation", { text: "" }],
    ["lesson", { promptId: "g-01", prompt: "A prompt?", text: "" }],
  ] as const)("%s with nothing written is empty", (type, data) => {
    expect(modules[type].isEmpty(data)).toBe(true);
  });

  test.each([
    ["priority", { items: [{ text: "", done: true }] }],
    ["grateful", { items: ["", "tea"] }],
    ["affirmation", { text: "I can." }],
    ["lesson", { promptId: null, prompt: null, text: "Old answer." }],
  ] as const)("%s with something in it is not", (type, data) => {
    expect(modules[type].isEmpty(data)).toBe(false);
  });
});

describe("registry", () => {
  test("every definition is an object-shaped kind with a positive limit", () => {
    for (const type of DEFAULT_MODULES) {
      const definition = modules[type];
      expect(["checklist", "list", "text", "prompted"]).toContain(
        definition.kind,
      );
      expect(definition.maxLength).toBeGreaterThan(0);
      expect(typeof definition.empty).toBe("object");
    }
  });

  test("definition keys fit the database's type format", () => {
    for (const type of Object.keys(modules)) {
      expect(type).toMatch(/^[a-z][a-z_]{0,31}$/);
    }
  });

  test("default modules leave out retired ones", () => {
    for (const type of DEFAULT_MODULES) {
      expect(modules[type].retired).toBe(false);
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
