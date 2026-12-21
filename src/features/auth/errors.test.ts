import { describe, expect, test } from "vitest";
import { GENERIC_AUTH_ERROR, authErrorMessage } from "./errors";

describe("authErrorMessage", () => {
  test("gives the same message for a wrong password and an unknown email", () => {
    expect(authErrorMessage("invalid_credentials")).toBe(
      "Invalid email or password.",
    );
  });

  test("explains an unconfirmed email", () => {
    expect(authErrorMessage("email_not_confirmed")).toMatch(
      /confirm your email/,
    );
  });

  test("explains reusing the current password", () => {
    expect(authErrorMessage("same_password")).toMatch(/different/);
  });

  test.each([undefined, "", "something_new"])("falls back for %j", (code) => {
    expect(authErrorMessage(code)).toBe(GENERIC_AUTH_ERROR);
  });
});
