"use client";

import { useActionState, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { type DeleteAccountState, deleteAccount } from "../actions";

// "Delete account": hidden behind a first tap, then needs "delete" typed.
export function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [state, action, pending] = useActionState<DeleteAccountState, FormData>(
    deleteAccount,
    {},
  );
  const id = useId();
  const ready = typed.trim().toLowerCase() === "delete";

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="cursor-pointer self-start text-sm font-medium text-danger underline underline-offset-4"
      >
        Delete account
      </button>
    );
  }

  return (
    <form
      action={action}
      className="flex flex-col gap-3 rounded-lg border border-danger/40 bg-danger/5 p-4"
    >
      <p className="text-sm font-medium">Delete your account?</p>
      <p className="text-sm text-foreground/70">
        This deletes everything straight away: your journal, goals, moods,
        settings, profile and friendships. Friends simply stop seeing you. It
        can&apos;t be undone.
      </p>
      <label htmlFor={`${id}-confirm`} className="text-sm">
        Type <strong>delete</strong> to confirm
      </label>
      <input
        id={`${id}-confirm`}
        name="confirm"
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        className="h-12 w-full rounded-lg border border-foreground/20 bg-background px-3 text-base"
      />
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <Button
          type="submit"
          disabled={!ready || pending}
          className="bg-danger text-background hover:brightness-110"
        >
          {pending ? "Deleting…" : "Delete my account"}
        </Button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setTyped("");
          }}
          className="cursor-pointer text-sm font-medium underline underline-offset-4"
        >
          Keep my account
        </button>
      </div>
    </form>
  );
}
