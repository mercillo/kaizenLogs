import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Server-side guard for (app) pages. proxy.ts already redirects logged-out
// users; this is the second check, so a page never renders without a user.
// Reads cookies, so call it inside a <Suspense> boundary.
export async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) {
    redirect("/login");
  }
  return {
    id: data.claims.sub,
    email: data.claims.email as string | undefined,
  };
}

// The signed-in user's ID, or null. For server actions that should report
// "signed out" instead of redirecting.
export async function getUserId(): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims?.sub ?? null;
}
