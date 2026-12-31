import { describe, expect, test } from "vitest";
import { suggestUsername } from "./suggest";

describe("suggestUsername", () => {
  test.each([
    ["Marky Ercillo", undefined, "marky_ercillo"],
    ["José Pérez", undefined, "jose_perez"],
    ["  Sam  ", undefined, "sam"],
    [undefined, "josé.p+journal@example.com", "jose_p_journal"],
    ["Al", "alex.k@example.com", "alex_k"], // name too short: use the email
    ["李雷", "lei@example.com", "lei"], // nothing usable in the name
    ["A Very Long Name That Keeps Going", undefined, "a_very_long_name_tha"],
    ["Admin", "admin@example.com", ""], // reserved either way
    [undefined, undefined, ""],
  ])("%j / %j → %j", (name, email, expected) => {
    expect(suggestUsername(name, email)).toBe(expected);
  });

  test("never ends with an underscore after trimming to 20", () => {
    expect(suggestUsername("abcdefghijklmnopqrs tuv", undefined)).toBe(
      "abcdefghijklmnopqrs",
    );
  });
});
