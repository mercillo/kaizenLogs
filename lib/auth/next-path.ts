export const DEFAULT_AFTER_LOGIN = "/today";

// Only same-site relative paths are allowed after login, so a crafted
// ?next= can't send someone to another site (open redirect).
export function safeNextPath(next: string | null | undefined): string {
  if (
    !next ||
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.includes("\\")
  ) {
    return DEFAULT_AFTER_LOGIN;
  }
  return next;
}
