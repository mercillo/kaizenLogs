import { describe, expect, test } from "vitest";
import { lookBackDates } from "./looking-back";

const dates = (date: string) => lookBackDates(date).map((b) => b.date);

describe("lookBackDates", () => {
  test("an ordinary day", () => {
    expect(dates("2027-06-15")).toEqual([
      "2027-06-08",
      "2027-05-15",
      "2027-03-15",
      "2026-06-15",
    ]);
  });

  test("a week ago crosses the month and year", () => {
    expect(dates("2027-01-03")[0]).toBe("2026-12-27");
  });

  test("1 month before 31 March is the end of February", () => {
    expect(dates("2027-03-31")[1]).toBe("2027-02-28");
    expect(dates("2028-03-31")[1]).toBe("2028-02-29");
  });

  test("3 months before 31 May is the end of February", () => {
    expect(dates("2027-05-31")[2]).toBe("2027-02-28");
  });

  test("1 year after a leap day lands on 28 February", () => {
    expect(dates("2028-02-29")[3]).toBe("2027-02-28");
  });
});
