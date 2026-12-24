import { describe, expect, test } from "vitest";
import { validateSave } from "./validate-save";

const LA = "America/Los_Angeles";
const now = new Date("2026-12-19T07:30:00Z"); // Dec 18, 11:30 pm in LA

const valid = {
  date: "2026-12-18",
  type: "grateful",
  data: { items: [" coffee "] },
};

describe("validateSave", () => {
  test("accepts a valid save and returns the cleaned data", () => {
    expect(validateSave(valid, LA, now)).toEqual({
      ok: true,
      date: "2026-12-18",
      type: "grateful",
      data: { items: ["coffee"] },
    });
  });

  test("accepts a past day", () => {
    expect(validateSave({ ...valid, date: "2026-01-01" }, LA, now).ok).toBe(
      true,
    );
  });

  test.each([
    ["tomorrow in the user's zone", "2026-12-19"],
    ["an impossible date", "2026-02-30"],
    ["garbage", "not-a-date"],
    ["a number", 20261218],
    ["missing", undefined],
  ])("rejects a bad date: %s", (_label, date) => {
    expect(validateSave({ ...valid, date }, LA, now)).toEqual({
      ok: false,
      error: "You can only write on today or past days.",
    });
  });

  test.each(["mood", "", null, "__proto__"])(
    "rejects unknown type %j",
    (type) => {
      expect(validateSave({ ...valid, type }, LA, now)).toEqual({
        ok: false,
        error: "Unknown section.",
      });
    },
  );

  test.each([
    ["too many items", { items: ["a", "b", "c", "d"] }],
    ["wrong shape", "not a list"],
    ["too long", { items: ["a".repeat(201)] }],
  ])("rejects bad data: %s", (_label, data) => {
    expect(validateSave({ ...valid, data }, LA, now).ok).toBe(false);
  });
});
