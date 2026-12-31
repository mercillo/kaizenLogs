import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { cookieOptions } from "@/lib/supabase/cookie-options";
import { DEFAULT_AFTER_LOGIN } from "@/features/auth/next-path";

// Pages for signed-out visitors. Signed-in visitors are sent to the app.
const SIGNED_OUT_PAGES = new Set(["/", "/login", "/signup"]);

// Also reachable without a session, but signed-in visitors may use them too.
const OPEN_PAGES = new Set(["/forgot-password", "/privacy"]);

// Routes reachable without a session. Everything else requires sign-in.
function isPublicPath(pathname: string) {
  return (
    SIGNED_OUT_PAGES.has(pathname) ||
    OPEN_PAGES.has(pathname) ||
    pathname.startsWith("/auth/")
  );
}

// Refreshes the Supabase session on every request and writes the updated
// cookies to both the request (for Server Components) and the response (for the browser).
// Then sends logged-out users to /login and logged-in users away from it.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookieOptions,
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
        },
      },
    },
  );

  // Don't run code between createServerClient and getClaims(): it validates
  // the JWT and triggers the refresh.
  const { data } = await supabase.auth.getClaims();
  const signedIn = !!data?.claims;
  const { pathname, search } = request.nextUrl;

  if (!signedIn && !isPublicPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return redirectWithCookies(url, response);
  }

  if (signedIn && SIGNED_OUT_PAGES.has(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = DEFAULT_AFTER_LOGIN;
    url.search = "";
    return redirectWithCookies(url, response);
  }

  return response;
}

// A redirect must carry any refreshed session cookies, or the browser and
// server fall out of sync and the user gets signed out.
function redirectWithCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url);
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}
