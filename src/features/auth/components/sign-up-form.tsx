"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type AuthFormState, signUpWithEmail } from "@/features/auth/actions";
import { PASSWORD_MIN } from "@/features/auth/schema";

const initialState: AuthFormState = { status: "idle" };

export function SignUpForm() {
  const [state, formAction, pending] = useActionState(
    signUpWithEmail,
    initialState,
  );

  if (state.status === "sent") {
    return (
      <Alert tone="success">
        Check your email. If <strong>{state.email}</strong> can be used, we sent
        a link to confirm it. The link signs you in.
      </Alert>
    );
  }

  const errors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {state.status === "error" && state.message && (
        <Alert tone="error">{state.message}</Alert>
      )}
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
      <Input
        name="password"
        type="password"
        label="Password"
        autoComplete="new-password"
        required
        minLength={PASSWORD_MIN}
        hint={`At least ${PASSWORD_MIN} characters.`}
        error={errors?.password}
      />
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Creating account…" : "Sign up with email"}
      </Button>
    </form>
  );
}
