import { describe, expect, test } from "vitest";
import { MAX_BODY_LENGTH, entrySchema } from "./schema";

describe("entrySchema", () => {
  test("trims the body", () => {
    expect(entrySchema.parse({ body: "  grateful for coffee  " })).toEqual({
      body: "grateful for coffee",
    });
  });

  test.each(["", "   "])("rejects an empty body %j", (body) => {
    expect(entrySchema.safeParse({ body }).success).toBe(false);
  });

  test("rejects a body over the limit", () => {
    const body = "a".repeat(MAX_BODY_LENGTH + 1);
    expect(entrySchema.safeParse({ body }).success).toBe(false);
  });
});
