import { describe, expect, test } from "vitest";
import {
  PASSWORD_MAX,
  resetPasswordSchema,
  firstFieldErrors,
  signInSchema,
  signUpSchema,
} from "./schema";

describe("signUpSchema", () => {
  test("trims and lowercases the email", () => {
    const result = signUpSchema.parse({
      email: "  Me@Example.COM ",
      password: "long enough",
    });
    expect(result.email).toBe("me@example.com");
  });

  test.each(["", "not-an-email", "a@b"])("rejects email %j", (email) => {
    expect(
      signUpSchema.safeParse({ email, password: "long enough" }).success,
    ).toBe(false);
  });

  test.each(["", "short", "a".repeat(PASSWORD_MAX + 1)])(
    "rejects password of length %#",
    (password) => {
      expect(
        signUpSchema.safeParse({ email: "me@example.com", password }).success,
      ).toBe(false);
    },
  );

  test("reports the first error per field", () => {
    const result = signUpSchema.safeParse({ email: "nope", password: "short" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(firstFieldErrors(result.error)).toEqual({
        email: "Enter a valid email address.",
        password: "Use at least 8 characters.",
        confirm: undefined,
      });
    }
  });
});

describe("signInSchema", () => {
  test("accepts any non-empty password", () => {
    expect(
      signInSchema.safeParse({ email: "me@example.com", password: "x" })
        .success,
    ).toBe(true);
  });

  test("rejects an empty password", () => {
    expect(
      signInSchema.safeParse({ email: "me@example.com", password: "" }).success,
    ).toBe(false);
  });
});

describe("resetPasswordSchema", () => {
  test("accepts matching passwords", () => {
    expect(
      resetPasswordSchema.safeParse({
        password: "long enough",
        confirm: "long enough",
      }).success,
    ).toBe(true);
  });

  test("flags a mismatch on the confirm field", () => {
    const result = resetPasswordSchema.safeParse({
      password: "long enough",
      confirm: "long enougH",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(firstFieldErrors(result.error).confirm).toBe(
        "Passwords don't match.",
      );
    }
  });

  test("applies the sign-up length rules", () => {
    expect(
      resetPasswordSchema.safeParse({ password: "short", confirm: "short" })
        .success,
    ).toBe(false);
  });
});
