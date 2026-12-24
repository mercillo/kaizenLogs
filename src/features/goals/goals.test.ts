import { describe, expect, test } from "vitest";
import { periodSections, parsePeriodBlock } from "./registry";
import { PERIOD_ERROR, isEditablePeriod, validatePeriodSave } from "./validate";

const goal = (over: Partial<Record<string, unknown>> = {}) => ({
  id: "a1b2c3",
  text: "Run a half marathon",
  status: "in_progress",
  due: "2027-06-01",
  ...over,
});

describe("goals kind", () => {
  test("accepts goals and keeps their ids", () => {
    const data = {
      items: [goal(), goal({ id: "z9", text: "Read 20 books", due: null })],
    };
    expect(parsePeriodBlock("year", "goals", data)).toEqual({
      ok: true,
      type: "goals",
      data,
    });
  });

  test("a goal without a due date reads as due: null", () => {
    const noDue = { id: "a1", text: "Read", status: "done" };
    expect(
      periodSections.year.goals.read({ items: [noDue] }).items[0].due,
    ).toBeNull();
  });

  test("drops goals with no text, wherever they are", () => {
    const result = parsePeriodBlock("month", "goals", {
      items: [goal({ id: "a", text: " " }), goal({ id: "b" })],
    });
    expect(result).toMatchObject({ ok: true, data: { items: [{ id: "b" }] } });
  });

  test.each([
    ["an unknown status", { items: [goal({ status: "maybe" })] }],
    ["an impossible due date", { items: [goal({ due: "2027-02-30" })] }],
    ["a bad id", { items: [goal({ id: "<script>" })] }],
    ["two goals with one id", { items: [goal(), goal()] }],
    ["an extra field", { items: [goal({ why: "because" })] }],
  ])("rejects %s", (_label, data) => {
    expect(parsePeriodBlock("year", "goals", data).ok).toBe(false);
  });

  test("limits: 10 a year, 5 a quarter or month", () => {
    const many = (n: number) => ({
      items: Array.from({ length: n }, (_, i) => goal({ id: `g${i}` })),
    });
    expect(parsePeriodBlock("year", "goals", many(10)).ok).toBe(true);
    expect(parsePeriodBlock("year", "goals", many(11)).ok).toBe(false);
    expect(parsePeriodBlock("quarter", "goals", many(6)).ok).toBe(false);
    expect(parsePeriodBlock("month", "goals", many(5)).ok).toBe(true);
  });

  test("isEmpty", () => {
    expect(periodSections.year.goals.isEmpty({ items: [] })).toBe(true);
    expect(periodSections.year.goals.isEmpty({ items: [goal()] })).toBe(false);
  });

  test("unknown section types are refused", () => {
    expect(parsePeriodBlock("year", "priority", { items: [] }).ok).toBe(false);
  });
});

describe("which periods can be edited", () => {
  // Joined 22 Dec 2026; now is 24 Dec 2026 in Los Angeles.
  const days = { timeZone: "America/Los_Angeles", startDate: "2026-12-22" };
  const now = new Date("2026-12-24T20:00:00Z");

  test.each([
    ["year", "2026-01-01", true],
    ["year", "2027-01-01", true], // next month is in 2027
    ["year", "2028-01-01", false],
    ["year", "2025-01-01", false],
    ["quarter", "2026-10-01", true],
    ["quarter", "2027-01-01", true],
    ["quarter", "2027-04-01", false],
    ["month", "2026-12-01", true],
    ["month", "2027-01-01", true],
    ["month", "2027-02-01", false],
    ["month", "2026-11-01", false],
    ["quarter", "2026-11-01", false], // not a quarter's first day
  ] as const)("%s starting %s: %s", (period, start, expected) => {
    expect(isEditablePeriod(period, start, days, now)).toBe(expected);
  });

  test.each([
    { period: "week", start: "2027-01-01" },
    { period: "year", start: "2027-1-1" },
    { period: "year", start: 20270101 },
    { period: "month", start: "2027-02-01" },
  ])("validatePeriodSave refuses %j", (input) => {
    expect(
      validatePeriodSave(
        { ...input, type: "review", data: { text: "x" } },
        days,
        now,
      ),
    ).toEqual({ ok: false, error: PERIOD_ERROR });
  });

  test("validatePeriodSave accepts next year's review", () => {
    expect(
      validatePeriodSave(
        {
          period: "year",
          start: "2027-01-01",
          type: "review",
          data: { text: " Good " },
        },
        days,
        now,
      ),
    ).toEqual({
      ok: true,
      period: "year",
      start: "2027-01-01",
      type: "review",
      data: { text: "Good" },
    });
  });
});
