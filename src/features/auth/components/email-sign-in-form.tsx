"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type AuthFormState, signInWithEmail } from "@/features/auth/actions";

const initialState: AuthFormState = { status: "idle" };

export function EmailSignInForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState(
    signInWithEmail,
    initialState,
  );
  const errors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {state.status === "error" && state.message && (
        <Alert tone="error">{state.message}</Alert>
      )}
      {next && <input type="hidden" name="next" value={next} />}
      <Input
        name="email"
        type="email"
        label="Email"
        autoComplete="email"
        inputMode="email"
        required
        defaultValue={state.status === "error" ? state.email : undefined}
        error={errors?.email}
      />
      <div className="flex flex-col gap-2">
        <Input
          name="password"
          type="password"
          label="Password"
          autoComplete="current-password"
          required
          error={errors?.password}
        />
        <Link
          href="/forgot-password"
          className="self-end text-sm text-foreground/70 underline underline-offset-4"
        >
          Forgot password?
        </Link>
      </div>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
