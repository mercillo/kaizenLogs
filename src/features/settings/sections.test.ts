import { describe, expect, test } from "vitest";
import { DEFAULT_MODULES } from "@/features/entries/modules/registry";
import { keepRetired, parseSections, sectionRows } from "./sections";

describe("parseSections", () => {
  test("accepts any order of real sections", () => {
    expect(parseSections(["lesson", "priority"])).toEqual([
      "lesson",
      "priority",
    ]);
    expect(parseSections([...DEFAULT_MODULES])).toEqual(DEFAULT_MODULES);
  });

  test.each([
    ["nothing", []],
    ["not a list", "priority"],
    ["an unknown section", ["priority", "horoscope"]],
    ["a repeat", ["priority", "priority"]],
    ["a non-string", ["priority", 3]],
    ["an object key", ["constructor"]],
  ])("rejects %s", (_label, value) => {
    expect(parseSections(value)).toBeNull();
  });
});

describe("sectionRows", () => {
  test("your sections first, in your order, then the rest off", () => {
    const rows = sectionRows(["lesson", "priority"]);
    expect(rows.slice(0, 2)).toEqual([
      { type: "lesson", on: true },
      { type: "priority", on: true },
    ]);
    expect(rows.slice(2).every((row) => !row.on)).toBe(true);
    expect(rows.map((row) => row.type).sort()).toEqual(
      [...DEFAULT_MODULES].sort(),
    );
  });

  test("ignores unknown names in saved settings", () => {
    expect(sectionRows(["horoscope", "grateful"])[0]).toEqual({
      type: "grateful",
      on: true,
    });
  });
});

describe("keepRetired", () => {
  test("with no retired sections, the choice is kept as is", () => {
    expect(keepRetired(["priority"], ["priority", "grateful"])).toEqual([
      "priority",
    ]);
  });
});
