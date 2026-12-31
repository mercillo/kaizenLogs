"use server";

import { revalidatePath } from "next/cache";
import { getUserId } from "@/features/auth/user";
import { createClient } from "@/lib/supabase/server";
import { SEND_RESULTS, isSendResult } from "./results";

export type AddFriendState =
  | { status: "idle" }
  | { status: "done"; ok: boolean; message: string; username: string };

const SIGNED_OUT = "You've been signed out. Sign in again.";

// "Add a friend": sends a request to an exact username.
export async function sendFriendRequest(
  _previous: AddFriendState,
  formData: FormData,
): Promise<AddFriendState> {
  const username = (formData.get("username")?.toString() ?? "").trim();
  const done = (ok: boolean, message: string): AddFriendState => ({
    status: "done",
    ok,
    message,
    username,
  });
  // Same rules as usernames, checked loosely: the database does the lookup.
  const target = username.replace(/^@/, "").toLowerCase();
  if (!/^[a-z0-9_]{3,20}$/.test(target)) {
    return done(false, "Usernames are 3–20 letters, numbers or _.");
  }
  if (!(await getUserId())) return done(false, SIGNED_OUT);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("send_friend_request", {
    target_username: target,
  });
  if (error || !isSendResult(data)) {
    console.error(`sendFriendRequest failed: ${error?.code ?? "bad result"}`);
    return done(false, "Couldn't send the request. Try again.");
  }
  revalidatePath("/friends");
  const result = SEND_RESULTS[data];
  // Clear the box after a success; keep what was typed after a mistake.
  return {
    status: "done",
    ok: result.ok,
    message: result.message,
    username: result.ok ? "" : username,
  };
}

// Accept a request someone sent you.
export async function acceptFriendRequest(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("accept_friend_request", {
    request_id: id,
  });
  if (error) console.error(`acceptFriendRequest failed: ${error.code}`);
  revalidatePath("/friends");
}

// Decline (a request to you), cancel (a request you sent) or remove a friend:
// all three delete the row. Nobody is told.
export async function removeConnection(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("connections").delete().eq("id", id);
  if (error) console.error(`removeConnection failed: ${error.code}`);
  revalidatePath("/friends");
}
