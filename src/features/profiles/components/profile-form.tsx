"use client";

import { useActionState, useId } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type ProfileFormState, saveProfile } from "../actions";
import { DISPLAY_NAME_MAX, USERNAME_MAX, USERNAME_MIN } from "../username";

const initialState: ProfileFormState = { status: "idle" };

// Pick (or change) your username and the name friends see.
export function ProfileForm({
  initial,
  submitLabel,
  next,
  usernameNote,
  usernameLocked = false,
}: {
  initial?: { username: string; displayName: string };
  submitLabel: string;
  // Where to go after saving (the welcome screen's next step).
  next?: string;
  // Extra line under the username, e.g. the 30-day rule.
  usernameNote?: string;
  // Within 30 days of the last change: shown but can't be edited.
  usernameLocked?: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    saveProfile,
    initialState,
  );
  // Unique ids: Next keeps recently visited pages (hidden) in the DOM, and
  // this form appears on more than one.
  const id = useId();
  const values = state.status === "error" ? state.values : initial;
  const errors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      {state.status === "error" && state.message && (
        <Alert tone="error">{state.message}</Alert>
      )}
      {state.status === "saved" && <Alert tone="success">Saved.</Alert>}
      <Input
        name="username"
        id={`${id}-username`}
        label="Username"
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        required
        minLength={USERNAME_MIN}
        maxLength={USERNAME_MAX + 1} // room for a typed leading @
        hint={
          usernameNote ??
          `Friends add you by typing it exactly. ${USERNAME_MIN}–${USERNAME_MAX} letters, numbers or _.`
        }
        readOnly={usernameLocked}
        className={usernameLocked ? "bg-foreground/5 text-foreground/60" : ""}
        aria-readonly={usernameLocked || undefined}
        defaultValue={values?.username}
        error={errors?.username}
      />
      <Input
        name="displayName"
        id={`${id}-display-name`}
        label="Your name"
        autoComplete="nickname"
        required
        maxLength={DISPLAY_NAME_MAX}
        hint="What friends see, e.g. “Sam feels calm today”."
        defaultValue={values?.displayName}
        error={errors?.displayName}
      />
      <Button
        type="submit"
        disabled={pending}
        className="w-full sm:w-auto sm:self-start"
      >
        {pending ? "Saving…" : submitLabel}
      </Button>
    </form>
  );
}
