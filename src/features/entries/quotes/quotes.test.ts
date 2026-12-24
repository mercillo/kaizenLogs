import { describe, expect, test } from "vitest";
import { QUOTES, STEP, quoteForDate } from "./quotes";

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

describe("the quote list", () => {
  test("every quote has text and an author, and none repeat", () => {
    for (const quote of QUOTES) {
      expect(quote.text.trim()).toBe(quote.text);
      expect(quote.text.length).toBeGreaterThan(0);
      expect(quote.author.length).toBeGreaterThan(0);
    }
    expect(new Set(QUOTES.map((quote) => quote.text)).size).toBe(QUOTES.length);
  });

  test("quotes are two sentences at most", () => {
    for (const { text } of QUOTES) {
      const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
      expect(sentences.length, text).toBeLessThanOrEqual(2);
    }
  });

  test("the daily step shares no factor with the list's length", () => {
    // Otherwise some quotes would never come up. If this fails after
    // adding quotes, add or remove one more.
    expect(gcd(STEP, QUOTES.length)).toBe(1);
  });
});

describe("quoteForDate", () => {
  test("the same date always gives the same quote", () => {
    expect(quoteForDate("2026-12-24")).toBe(quoteForDate("2026-12-24"));
  });

  test("goes through every quote before repeating", () => {
    const start = Date.UTC(2026, 11, 1);
    const seen = new Set(
      Array.from({ length: QUOTES.length }, (_, i) =>
        quoteForDate(
          new Date(start + i * 86_400_000).toISOString().slice(0, 10),
        ),
      ),
    );
    expect(seen.size).toBe(QUOTES.length);
  });
});
