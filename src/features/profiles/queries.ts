import "server-only";
import { cache } from "react";
import { getUserId } from "@/features/auth/user";
import { createClient } from "@/lib/supabase/server";

export type MyProfile = {
  userId: string;
  username: string;
  displayName: string;
  // When the username last changed; null if never (migration 0006).
  usernameChangedAt: string | null;
};

// The signed-in user's profile, or null before they pick a username.
// Filters by your id: RLS also shows profiles of people you have a request
// with or are friends with (0007). cache() runs it once per request.
export const getMyProfile = cache(async (): Promise<MyProfile | null> => {
  const userId = await getUserId();
  if (!userId) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("user_id, username, display_name, username_changed_at")
    .eq("user_id", userId)
    .maybeSingle<{
      user_id: string;
      username: string;
      display_name: string;
      username_changed_at: string | null;
    }>();
  if (error) throw error;
  return (
    data && {
      userId: data.user_id,
      username: data.username,
      displayName: data.display_name,
      usernameChangedAt: data.username_changed_at,
    }
  );
});
