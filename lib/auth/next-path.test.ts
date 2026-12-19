import { describe, expect, test } from "vitest";
import { DEFAULT_AFTER_LOGIN, safeNextPath } from "./next-path";

describe("safeNextPath", () => {
  test.each(["/today", "/entry/123", "/log?month=2026-10"])(
    "keeps relative path %s",
    (path) => {
      expect(safeNextPath(path)).toBe(path);
    },
  );

  test.each([
    null,
    undefined,
    "",
    "today",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
  ])("falls back for %s", (path) => {
    expect(safeNextPath(path)).toBe(DEFAULT_AFTER_LOGIN);
  });
});
