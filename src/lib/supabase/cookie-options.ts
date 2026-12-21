import type { CookieOptionsWithName } from "@supabase/ssr";

// Only server code uses Supabase, so the session cookie can be hidden from
// page scripts (httpOnly). Over HTTPS only in production; localhost is http.
export const cookieOptions: CookieOptionsWithName = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};
