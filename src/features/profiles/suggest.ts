import { USERNAME_MAX, USERNAME_MIN, usernameSchema } from "./username";

// A starting suggestion for the welcome screen, from your name or the part
// of your email before the @. "Marky Ercillo" → "marky_ercillo",
// "josé.p@x.com" → "jose_p". Empty if nothing usable comes out. It may
// already be taken: the form says so and you pick another.
export function suggestUsername(
  name: string | undefined,
  email: string | undefined,
): string {
  for (const source of [name, email?.split("@")[0]]) {
    if (!source) continue;
    const base = source
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "") // é → e
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, USERNAME_MAX)
      .replace(/_+$/, "");
    if (base.length >= USERNAME_MIN && usernameSchema.safeParse(base).success) {
      return base;
    }
  }
  return "";
}
