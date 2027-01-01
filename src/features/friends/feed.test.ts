import { describe, expect, it } from "vitest";
import {
  FEED_MAX_WEEKS,
  feedDayLabel,
  feedStart,
  feelsVerb,
  parseWeeks,
  suggestCheckIn,
} from "./feed";

const TODAY = "2026-12-30"; // a Wednesday

describe("feedDayLabel", () => {
  it("labels today, yesterday and older days", () => {
    expect(feedDayLabel("2026-12-30", TODAY)).toBe("Today · Dec 30");
    expect(feedDayLabel("2026-12-29", TODAY)).toBe("Yesterday · Dec 29");
    expect(feedDayLabel("2026-12-27", TODAY)).toBe("Sunday · Dec 27");
  });

  it("works across a month and year boundary", () => {
    expect(feedDayLabel("2026-12-31", "2027-01-01")).toBe("Yesterday · Dec 31");
    expect(feedDayLabel("2026-12-28", "2027-01-01")).toBe("Monday · Dec 28");
  });

  it("treats a friend already on tomorrow as today", () => {
    expect(feedDayLabel("2026-12-31", TODAY)).toBe("Today · Dec 31");
    expect(feelsVerb("2026-12-31", TODAY)).toBe("feels");
  });
});

describe("feelsVerb", () => {
  it("is 'feels' today and 'felt' before", () => {
    expect(feelsVerb(TODAY, TODAY)).toBe("feels");
    expect(feelsVerb("2026-12-29", TODAY)).toBe("felt");
  });
});

describe("suggestCheckIn", () => {
  it("only for hard moods from today or yesterday", () => {
    expect(suggestCheckIn({ mood: "sad" }, TODAY, TODAY)).toBe(true);
    expect(suggestCheckIn({ mood: "anxious" }, "2026-12-29", TODAY)).toBe(true);
    expect(suggestCheckIn({ mood: "angry" }, "2026-12-28", TODAY)).toBe(false);
    expect(suggestCheckIn({ mood: "happy" }, TODAY, TODAY)).toBe(false);
    expect(suggestCheckIn({ mood: "tired" }, TODAY, TODAY)).toBe(false);
  });

  it("for a sick friend, but never for a custom feeling", () => {
    expect(suggestCheckIn({ mood: "sick" }, TODAY, TODAY)).toBe(true);
    expect(
      suggestCheckIn(
        { mood: "custom", label: "awful", emoji: "😩" },
        TODAY,
        TODAY,
      ),
    ).toBe(false);
  });
});

describe("parseWeeks and feedStart", () => {
  it("defaults to 1 and caps the number of weeks", () => {
    expect(parseWeeks(undefined)).toBe(1);
    expect(parseWeeks("0")).toBe(1);
    expect(parseWeeks("-2")).toBe(1);
    expect(parseWeeks("1.5")).toBe(1);
    expect(parseWeeks("abc")).toBe(1);
    expect(parseWeeks(["2"])).toBe(1);
    expect(parseWeeks("3")).toBe(3);
    expect(parseWeeks("999")).toBe(FEED_MAX_WEEKS);
  });

  it("one week is today and the 6 days before", () => {
    expect(feedStart(TODAY, 1)).toBe("2026-12-24");
    expect(feedStart(TODAY, 2)).toBe("2026-12-17");
  });
});
