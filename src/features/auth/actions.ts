"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authErrorMessage } from "@/features/auth/errors";
import { safeNextPath } from "@/features/auth/next-path";
import {
  type FieldErrors,
  firstFieldErrors,
  signInSchema,
  signUpSchema,
} from "@/features/auth/schema";
import { createClient } from "@/lib/supabase/server";

export type AuthFormState =
  | { status: "idle" }
  | {
      status: "error";
      message?: string;
      fieldErrors?: FieldErrors;
      email: string;
    }
  | { status: "sent"; email: string };

// The site's own address, used to build links back to it. Supabase only
// follows links on its Redirect URLs allow-list, so a forged header can't
// send anyone elsewhere.
async function getOrigin() {
  const headerList = await headers();
  return (
    headerList.get("origin") ??
    `${headerList.get("x-forwarded-proto") ?? "http"}://${headerList.get("host")}`
  );
}

function readCredentials(formData: FormData) {
  return {
    email: formData.get("email")?.toString() ?? "",
    password: formData.get("password")?.toString() ?? "",
  };
}

export async function signInWithGoogle(formData: FormData) {
  const origin = await getOrigin();
  const next = safeNextPath(formData.get("next")?.toString());

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error || !data.url) {
    redirect("/login?error=oauth");
  }
  redirect(data.url);
}

export async function signInWithEmail(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const input = readCredentials(formData);
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "error",
      fieldErrors: firstFieldErrors(parsed.error),
      email: input.email,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return {
      status: "error",
      message: authErrorMessage(error.code),
      email: input.email,
    };
  }

  redirect(safeNextPath(formData.get("next")?.toString()));
}

// Always ends in "check your email", even if the address already has an
// account (Supabase sends nothing then), so sign-up can't reveal who's a user.
export async function signUpWithEmail(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const input = readCredentials(formData);
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "error",
      fieldErrors: firstFieldErrors(parsed.error),
      email: input.email,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    ...parsed.data,
    options: { emailRedirectTo: `${await getOrigin()}/auth/confirm` },
  });
  if (error) {
    return {
      status: "error",
      message: authErrorMessage(error.code),
      email: input.email,
    };
  }

  return { status: "sent", email: parsed.data.email };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
