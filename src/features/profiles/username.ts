import { z } from "zod";

// Username and display name rules. The database checks the same ones
// (migration 0005); a test keeps the two in step.

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;
export const DISPLAY_NAME_MAX = 40;
export const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

// Names that could pass for the app or staff, or read like a page.
// prettier-ignore
export const RESERVED_USERNAMES = [
  "admin", "administrator", "api", "friends", "help", "kaizen", "kaizenlogs",
  "login", "mod", "moderator", "null", "official", "privacy", "root",
  "settings", "signup", "staff", "support", "system", "team", "today",
  "undefined",
] as const;

const reserved: ReadonlySet<string> = new Set(RESERVED_USERNAMES);

// Typed "@Sam " is read as "sam": people type usernames the way they see
// them, so case, spaces and a leading @ don't matter.
export function normalizeUsername(value: string): string {
  return value.trim().replace(/^@/, "").toLowerCase();
}

export const usernameSchema = z
  .string()
  .transform(normalizeUsername)
  .pipe(
    z
      .string()
      .min(USERNAME_MIN, `Use at least ${USERNAME_MIN} characters.`)
      .max(USERNAME_MAX, `Use at most ${USERNAME_MAX} characters.`)
      .regex(USERNAME_PATTERN, "Use only letters, numbers and _.")
      .refine((name) => !reserved.has(name), "That username isn't available."),
  );

export const displayNameSchema = z
  .string()
  .transform((value) => value.trim().replace(/\s+/g, " "))
  .pipe(
    z
      .string()
      .min(1, "Enter the name friends will see.")
      .max(DISPLAY_NAME_MAX, `Use at most ${DISPLAY_NAME_MAX} characters.`)
      .refine(
        (name) => !/\p{Cc}/u.test(name),
        "Remove the special characters.",
      ),
  );

export const profileSchema = z.object({
  username: usernameSchema,
  displayName: displayNameSchema,
});

export type Profile = z.output<typeof profileSchema>;

// How often a username can change. Must match migration 0006.
export const USERNAME_CHANGE_DAYS = 30;

// When you can next change your username, or null if you can now. The
// first change has no wait (`changedAt` is null until then).
export function nextUsernameChange(
  changedAt: string | null,
  now = new Date(),
): Date | null {
  if (!changedAt) return null;
  const next = new Date(changedAt);
  next.setUTCDate(next.getUTCDate() + USERNAME_CHANGE_DAYS);
  return next > now ? next : null;
}
