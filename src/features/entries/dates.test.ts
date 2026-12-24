import { describe, expect, test } from "vitest";
import {
  calendarWeeks,
  formatEntryDate,
  formatMonth,
  isEditableDate,
  isValidMonth,
  monthDays,
  monthOf,
  shiftMonth,
  isValidISODate,
  isValidTimeZone,
  shiftDate,
  todayIn,
} from "./dates";

const LA = "America/Los_Angeles";

describe("todayIn", () => {
  test("11:30 pm in Los Angeles is still today there, though it's tomorrow in UTC", () => {
    const now = new Date("2026-12-19T07:30:00Z"); // 11:30 pm Dec 18 in LA
    expect(todayIn(LA, now)).toBe("2026-12-18");
    expect(todayIn("UTC", now)).toBe("2026-12-19");
  });

  test("rolls over at local midnight", () => {
    expect(todayIn(LA, new Date("2026-12-19T08:00:00Z"))).toBe("2026-12-19");
  });

  test("time zones ahead of UTC", () => {
    // 10 am Dec 18 UTC is already Dec 19 in Auckland (UTC+13 in summer).
    expect(todayIn("Pacific/Auckland", new Date("2026-12-18T12:00:00Z"))).toBe(
      "2026-12-19",
    );
  });

  describe("daylight saving days in Los Angeles", () => {
    test("spring forward (Mar 8, 2026): the date holds through the skipped hour", () => {
      expect(todayIn(LA, new Date("2026-03-08T09:59:00Z"))).toBe("2026-03-08"); // 1:59 am PST
      expect(todayIn(LA, new Date("2026-03-08T10:00:00Z"))).toBe("2026-03-08"); // 3:00 am PDT
      expect(todayIn(LA, new Date("2026-03-09T06:59:00Z"))).toBe("2026-03-08"); // 11:59 pm PDT
      expect(todayIn(LA, new Date("2026-03-09T07:00:00Z"))).toBe("2026-03-09"); // midnight PDT
    });

    test("fall back (Nov 1, 2026): midnight moves from 7:00 to 8:00 UTC", () => {
      expect(todayIn(LA, new Date("2026-11-01T06:59:00Z"))).toBe("2026-10-31"); // 11:59 pm PDT
      expect(todayIn(LA, new Date("2026-11-01T07:00:00Z"))).toBe("2026-11-01"); // midnight PDT
      expect(todayIn(LA, new Date("2026-11-02T07:59:00Z"))).toBe("2026-11-01"); // 11:59 pm PST
      expect(todayIn(LA, new Date("2026-11-02T08:00:00Z"))).toBe("2026-11-02"); // midnight PST
    });
  });
});

describe("isValidISODate", () => {
  test.each(["2026-12-18", "2028-02-29", "2000-01-01"])(
    "accepts %s",
    (value) => {
      expect(isValidISODate(value)).toBe(true);
    },
  );

  test.each([
    "2026-02-30",
    "2026-02-29",
    "2026-13-01",
    "2026-00-10",
    "2026-1-5",
    "not-a-date",
    "",
    "2026-12-18T00:00:00Z",
  ])("rejects %j", (value) => {
    expect(isValidISODate(value)).toBe(false);
  });
});

describe("isEditableDate", () => {
  const now = new Date("2026-12-19T07:30:00Z"); // Dec 18, 11:30 pm in LA
  const days = { timeZone: LA, startDate: "2026-12-01" };

  test("today and past days since the journal started are editable", () => {
    expect(isEditableDate("2026-12-18", days, now)).toBe(true);
    expect(isEditableDate("2026-12-11", days, now)).toBe(true);
    expect(isEditableDate("2026-12-01", days, now)).toBe(true);
  });

  test("days before the journal started are not", () => {
    expect(isEditableDate("2026-11-30", days, now)).toBe(false);
    expect(isEditableDate("2020-01-01", days, now)).toBe(false);
  });

  test("tomorrow is not, even when it's already tomorrow in UTC", () => {
    expect(isEditableDate("2026-12-19", days, now)).toBe(false);
    expect(
      isEditableDate("2026-12-19", { ...days, timeZone: "UTC" }, now),
    ).toBe(true);
  });

  test.each(["2026-02-30", "not-a-date"])("rejects invalid %j", (value) => {
    expect(isEditableDate(value, days, now)).toBe(false);
  });
});

describe("isValidTimeZone", () => {
  test.each([LA, "UTC", "Europe/London", "Asia/Kolkata"])(
    "accepts %s",
    (tz) => {
      expect(isValidTimeZone(tz)).toBe(true);
    },
  );

  test.each(["Mars/Olympus", "", "not a zone"])("rejects %j", (tz) => {
    expect(isValidTimeZone(tz)).toBe(false);
  });
});

describe("formatEntryDate", () => {
  test("formats a date without shifting the day", () => {
    expect(formatEntryDate("2026-12-18")).toBe("Friday, December 18, 2026");
  });
});

describe("shiftDate", () => {
  test.each([
    ["2026-12-18", 1, "2026-12-19"],
    ["2026-12-31", 1, "2027-01-01"],
    ["2026-03-01", -1, "2026-02-28"],
    ["2028-03-01", -1, "2028-02-29"],
    ["2026-03-08", 1, "2026-03-09"],
    ["2026-11-01", -1, "2026-10-31"],
  ])("%s %+i day -> %s", (date, days, expected) => {
    expect(shiftDate(date, days)).toBe(expected);
  });
});

describe("months", () => {
  test.each(["2026-12", "2027-01", "1999-02"])("%s is a valid month", (m) => {
    expect(isValidMonth(m)).toBe(true);
  });

  test.each(["2026-13", "2026-00", "2026-1", "0999-01", "garbage", ""])(
    "%j is not",
    (m) => {
      expect(isValidMonth(m)).toBe(false);
    },
  );

  test("shiftMonth crosses years both ways", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
    expect(shiftMonth("2026-03", -14)).toBe("2025-01");
  });

  test("monthDays knows month lengths and leap years", () => {
    expect(monthDays("2026-12")).toHaveLength(31);
    expect(monthDays("2026-02")).toHaveLength(28);
    expect(monthDays("2028-02")).toHaveLength(29);
    expect(monthDays("2026-04").at(-1)).toBe("2026-04-30");
  });

  test("calendarWeeks starts on Sunday and pads with nulls", () => {
    // 1 December 2026 is a Tuesday.
    const weeks = calendarWeeks("2026-12");
    expect(weeks[0]).toEqual([
      null,
      null,
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
    ]);
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
  });

  test("formatMonth", () => {
    expect(formatMonth("2026-12")).toBe("December 2026");
  });

  test("monthOf", () => {
    expect(monthOf("2026-12-18")).toBe("2026-12");
  });
});
