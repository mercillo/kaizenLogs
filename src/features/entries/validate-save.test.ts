import { describe, expect, test } from "vitest";
import { DATE_ERROR, validateSave } from "./validate-save";

const LA = "America/Los_Angeles";
const now = new Date("2026-12-19T07:30:00Z"); // Dec 18, 11:30 pm in LA
const days = { timeZone: LA, startDate: "2026-01-01" };

const valid = {
  date: "2026-12-18",
  type: "grateful",
  data: { items: [" coffee "] },
};

describe("validateSave", () => {
  test("accepts a valid save and returns the cleaned data", () => {
    expect(validateSave(valid, days, now)).toEqual({
      ok: true,
      date: "2026-12-18",
      type: "grateful",
      data: { items: ["coffee"] },
    });
  });

  test("accepts a past day", () => {
    expect(validateSave({ ...valid, date: "2026-01-01" }, days, now).ok).toBe(
      true,
    );
  });

  test.each([
    ["tomorrow in the user's zone", "2026-12-19"],
    ["before the journal started", "2025-12-31"],
    ["an impossible date", "2026-02-30"],
    ["garbage", "not-a-date"],
    ["a number", 20261218],
    ["missing", undefined],
  ])("rejects a bad date: %s", (_label, date) => {
    expect(validateSave({ ...valid, date }, days, now)).toEqual({
      ok: false,
      error: DATE_ERROR,
    });
  });

  test.each(["mood", "", null, "__proto__"])(
    "rejects unknown type %j",
    (type) => {
      expect(validateSave({ ...valid, type }, days, now)).toEqual({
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
    expect(validateSave({ ...valid, data }, days, now).ok).toBe(false);
  });
});
