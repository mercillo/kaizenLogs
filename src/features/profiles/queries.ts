import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type MyProfile = {
  username: string;
  displayName: string;
  // When the username last changed; null if never (migration 0006).
  usernameChangedAt: string | null;
};

// The signed-in user's profile, or null before they pick a username.
// RLS limits the query to their own row. cache() runs it once per request.
export const getMyProfile = cache(async (): Promise<MyProfile | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("username, display_name, username_changed_at")
    .maybeSingle<{
      username: string;
      display_name: string;
      username_changed_at: string | null;
    }>();
  if (error) throw error;
  return (
    data && {
      username: data.username,
      displayName: data.display_name,
      usernameChangedAt: data.username_changed_at,
    }
  );
});
