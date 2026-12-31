import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { SEND_RESULTS, isSendResult } from "./results";

describe("send_friend_request results", () => {
  const sql = readFileSync("supabase/migrations/0007_friends.sql", "utf8");

  test("every word the SQL returns has a message", () => {
    const returned = [...sql.matchAll(/return '([a-z_]+)';/g)].map((m) => m[1]);
    expect(new Set(returned)).toEqual(new Set(Object.keys(SEND_RESULTS)));
  });

  test.each(["sent", "limit_day"])("%s is a result", (word) => {
    expect(isSendResult(word)).toBe(true);
  });

  test.each(["", "SENT", "constructor", null, 3])("%j is not", (value) => {
    expect(isSendResult(value)).toBe(false);
  });
});
