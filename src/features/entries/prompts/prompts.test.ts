import { describe, expect, test } from "vitest";
import { PROMPT_MAX_LENGTH } from "@/features/entries/modules/kinds/prompted";
import { STEP, differentPrompt, promptForDate } from "./pick";
import { PROMPTS } from "./prompts";

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

describe("the prompt list", () => {
  test("ids are unique and well formed", () => {
    const ids = PROMPTS.map((prompt) => prompt.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z]{1,3}-\d{2}$/);
  });

  test("texts are unique, non-empty and fit what's saved", () => {
    const texts = PROMPTS.map((prompt) => prompt.text);
    expect(new Set(texts).size).toBe(texts.length);
    for (const text of texts) {
      expect(text.trim()).toBe(text);
      expect(text.length).toBeGreaterThan(0);
      expect(text.length).toBeLessThanOrEqual(PROMPT_MAX_LENGTH);
    }
  });

  test("the daily step shares no factor with the list's length", () => {
    // Otherwise some prompts would never come up. If this fails after
    // adding prompts, add or remove one more.
    expect(gcd(STEP, PROMPTS.length)).toBe(1);
  });
});

describe("promptForDate", () => {
  test("the same date always gives the same prompt", () => {
    expect(promptForDate("2026-12-24", PROMPTS)).toBe(
      promptForDate("2026-12-24", PROMPTS),
    );
  });

  test("goes through every prompt before repeating", () => {
    const start = Date.UTC(2026, 11, 1);
    const days = Array.from({ length: PROMPTS.length }, (_, i) =>
      new Date(start + i * 86_400_000).toISOString().slice(0, 10),
    );
    const ids = days.map((day) => promptForDate(day, PROMPTS).id);
    expect(new Set(ids).size).toBe(PROMPTS.length);
  });

  test("works for dates before 1970", () => {
    expect(PROMPTS).toContain(promptForDate("1969-12-31", PROMPTS));
  });
});

describe("differentPrompt", () => {
  test.each([0, 0.5, 0.9999])(
    "never repeats the current one (random %d)",
    (r) => {
      const current = PROMPTS[0].id;
      const next = differentPrompt(current, PROMPTS, () => r);
      expect(next).toBeDefined();
      expect(next.id).not.toBe(current);
    },
  );
});
