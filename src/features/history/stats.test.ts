import { describe, expect, test } from "vitest";
import { currentStreak, lastSevenDays, monthProgress } from "./stats";

const days = (...list: string[]) => new Set(list);

describe("currentStreak", () => {
  test("counts days in a row up to today", () => {
    expect(
      currentStreak(
        days("2027-01-08", "2027-01-09", "2027-01-10"),
        "2027-01-10",
      ),
    ).toBe(3);
  });

  test("today not written yet keeps yesterday's streak alive", () => {
    expect(currentStreak(days("2027-01-08", "2027-01-09"), "2027-01-10")).toBe(
      2,
    );
  });

  test("a missed day ends it", () => {
    expect(currentStreak(days("2027-01-07", "2027-01-09"), "2027-01-10")).toBe(
      1,
    );
    expect(currentStreak(days("2027-01-07", "2027-01-08"), "2027-01-10")).toBe(
      0,
    );
  });

  test("crosses months and years", () => {
    expect(
      currentStreak(
        days("2026-12-30", "2026-12-31", "2027-01-01"),
        "2027-01-01",
      ),
    ).toBe(3);
  });

  test("nothing written", () => {
    expect(currentStreak(days(), "2027-01-10")).toBe(0);
  });
});

describe("monthProgress", () => {
  test("a past month counts out of all its days", () => {
    expect(
      monthProgress(
        "2027-01",
        days("2027-01-01", "2027-01-31"),
        "2026-12-01",
        "2027-03-01",
      ),
    ).toEqual({ done: 2, possible: 31 });
  });

  test("this month counts up to today", () => {
    expect(
      monthProgress(
        "2027-01",
        days("2027-01-01", "2027-01-05"),
        "2026-12-01",
        "2027-01-10",
      ),
    ).toEqual({ done: 2, possible: 10 });
  });

  test("the month you joined counts from your first day", () => {
    expect(
      monthProgress("2026-12", days("2026-12-24"), "2026-12-22", "2026-12-24"),
    ).toEqual({ done: 1, possible: 3 });
  });
});

describe("lastSevenDays", () => {
  test("is the 7 days ending today, oldest first, with what counted", () => {
    const days = lastSevenDays(
      new Set(["2026-12-31", "2026-12-29"]),
      "2026-12-31",
    );
    expect(days.map((d) => d.date)).toEqual([
      "2026-12-25",
      "2026-12-26",
      "2026-12-27",
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
    ]);
    expect(days.map((d) => d.initial).join("")).toBe("FSSMTWT");
    expect(days.filter((d) => d.counted).map((d) => d.date)).toEqual([
      "2026-12-29",
      "2026-12-31",
    ]);
    expect(days.filter((d) => d.isToday).map((d) => d.date)).toEqual([
      "2026-12-31",
    ]);
  });
});
