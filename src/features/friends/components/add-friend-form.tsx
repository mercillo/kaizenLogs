"use client";

import { useActionState, useId } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type AddFriendState, sendFriendRequest } from "../actions";

const initialState: AddFriendState = { status: "idle" };

export function AddFriendForm() {
  const [state, formAction, pending] = useActionState(
    sendFriendRequest,
    initialState,
  );
  const id = useId();
  return (
    <form action={formAction} className="flex flex-col gap-3" noValidate>
      <Input
        // A new key after each answer resets the box to what the server sent.
        key={
          state.status === "done"
            ? `${state.message}-${state.username}`
            : "idle"
        }
        id={`${id}-username`}
        name="username"
        label="Their username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        placeholder="@username"
        hint="Ask them for it: there's no search, so typing it exactly is the only way."
        defaultValue={state.status === "done" ? state.username : undefined}
      />
      {state.status === "done" && (
        <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>
      )}
      <Button
        type="submit"
        disabled={pending}
        className="w-full sm:w-auto sm:self-start"
      >
        {pending ? "Sending…" : "Send friend request"}
      </Button>
    </form>
  );
}
