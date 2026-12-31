"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { safeNextPath } from "@/features/auth/next-path";
import { getUserId } from "@/features/auth/user";
import { createClient } from "@/lib/supabase/server";
import { USERNAME_CHANGE_DAYS, profileSchema } from "./username";

export type ProfileFormState =
  | { status: "idle" }
  | {
      status: "error";
      message?: string;
      fieldErrors?: Partial<Record<"username" | "displayName", string>>;
      values: { username: string; displayName: string };
    }
  | { status: "saved" };

// Creates or updates your profile (username + display name).
export async function saveProfile(
  _previous: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const values = {
    username: formData.get("username")?.toString() ?? "",
    displayName: formData.get("displayName")?.toString() ?? "",
  };
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) {
    const fields = z.flattenError(parsed.error).fieldErrors;
    return {
      status: "error",
      values,
      fieldErrors: {
        username: fields.username?.[0],
        displayName: fields.displayName?.[0],
      },
    };
  }

  const userId = await getUserId();
  if (!userId) {
    return {
      status: "error",
      values,
      message: "You've been signed out. Sign in again.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").upsert(
    {
      user_id: userId,
      username: parsed.data.username,
      display_name: parsed.data.displayName,
    },
    { onConflict: "user_id" },
  );
  if (error) {
    console.error(`saveProfile failed: ${error.code}`);
    return { status: "error", values, ...profileErrorFor(error.code) };
  }

  revalidatePath("/", "layout");
  // The welcome screen moves on to its next step. Same-site paths only.
  const next = formData.get("next")?.toString();
  if (next) redirect(safeNextPath(next));
  return { status: "saved" };
}

function profileErrorFor(
  code: string | undefined,
): Pick<
  Extract<ProfileFormState, { status: "error" }>,
  "message" | "fieldErrors"
> {
  switch (code) {
    case "23505": // unique: someone already has it
      return { fieldErrors: { username: "That username is taken." } };
    case "23514": // a database check (rules out of step with the app's)
      return { fieldErrors: { username: "That username isn't available." } };
    case "KL430": // migration 0006
      return {
        fieldErrors: {
          username: `You can change your username once every ${USERNAME_CHANGE_DAYS} days.`,
        },
      };
    case "KL429":
      return { message: "You're saving very fast. Wait a minute, then retry." };
    default:
      return { message: "Couldn't save your profile. Try again." };
  }
}
