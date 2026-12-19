import { describe, expect, test } from "vitest";
import { formatEntryDate, todayISO } from "./dates";

describe("todayISO", () => {
  test("uses Pacific time, not UTC", () => {
    // 7am UTC on Dec 19 is still 11pm on Dec 18 in Los Angeles.
    expect(todayISO(new Date("2026-12-19T07:00:00Z"))).toBe("2026-12-18");
  });

  test("rolls over at Pacific midnight", () => {
    expect(todayISO(new Date("2026-12-19T08:00:00Z"))).toBe("2026-12-19");
  });
});

describe("formatEntryDate", () => {
  test("formats a date without shifting the day", () => {
    expect(formatEntryDate("2026-12-18")).toBe("Friday, December 18, 2026");
  });
});
