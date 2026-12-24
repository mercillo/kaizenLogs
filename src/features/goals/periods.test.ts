import { describe, expect, test } from "vitest";
import {
  dueLabel,
  isPeriodStart,
  periodEnd,
  periodLabel,
  periodRange,
  periodStart,
  shiftPeriod,
} from "./periods";

describe("periodStart", () => {
  test.each([
    ["year", "2027-08-19", "2027-01-01"],
    ["quarter", "2027-02-28", "2027-01-01"],
    ["quarter", "2027-05-01", "2027-04-01"],
    ["quarter", "2027-09-30", "2027-07-01"],
    ["quarter", "2027-12-31", "2027-10-01"],
    ["month", "2027-08-19", "2027-08-01"],
  ] as const)("%s containing %s starts %s", (period, date, start) => {
    expect(periodStart(period, date)).toBe(start);
  });

  test("isPeriodStart", () => {
    expect(isPeriodStart("quarter", "2027-04-01")).toBe(true);
    expect(isPeriodStart("quarter", "2027-05-01")).toBe(false);
    expect(isPeriodStart("year", "2027-02-01")).toBe(false);
    expect(isPeriodStart("month", "2027-02-01")).toBe(true);
  });
});

describe("moving between periods", () => {
  test("shiftPeriod crosses years", () => {
    expect(shiftPeriod("quarter", "2026-10-01", 1)).toBe("2027-01-01");
    expect(shiftPeriod("month", "2027-01-01", -1)).toBe("2026-12-01");
    expect(shiftPeriod("year", "2026-01-01", 1)).toBe("2027-01-01");
  });

  test("periodEnd", () => {
    expect(periodEnd("quarter", "2027-01-01")).toBe("2027-03-31");
    expect(periodEnd("month", "2028-02-01")).toBe("2028-02-29");
    expect(periodEnd("year", "2027-01-01")).toBe("2027-12-31");
  });
});

describe("labels", () => {
  test("periodLabel", () => {
    expect(periodLabel("year", "2027-01-01")).toBe("2027");
    expect(periodLabel("quarter", "2027-07-01")).toBe("Q3 2027");
    expect(periodLabel("month", "2027-07-01")).toBe("July 2027");
  });

  test("periodRange only for quarters", () => {
    expect(periodRange("quarter", "2027-01-01")).toBe("Jan–Mar");
    expect(periodRange("quarter", "2027-10-01")).toBe("Oct–Dec");
    expect(periodRange("month", "2027-01-01")).toBeNull();
  });

  test.each([
    ["2027-01-10", "2027-01-10", "due today"],
    ["2027-01-10", "2027-01-11", "due in 1 day"],
    ["2027-01-10", "2027-02-10", "due in 31 days"],
    ["2027-01-10", "2027-01-09", "1 day overdue"],
    ["2027-01-10", "2026-12-31", "10 days overdue"],
  ])("today %s, due %s: %s", (today, due, label) => {
    expect(dueLabel(today, due)).toBe(label);
  });
});
