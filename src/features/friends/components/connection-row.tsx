"use client";

import { useState, useTransition } from "react";
import { acceptFriendRequest, removeConnection } from "../actions";
import type { Connection } from "../queries";
import { Streak } from "./streak";

const link =
  "cursor-pointer text-sm font-medium underline underline-offset-4 disabled:cursor-default disabled:opacity-50";

// One person in a list, with what you can do: accept or decline a request
// to you, cancel one you sent, or remove a friend (asks first).
export function ConnectionRow({
  connection,
  kind,
  streak,
}: {
  connection: Connection;
  kind: "friend" | "received" | "sent";
  streak?: number;
}) {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const { person } = connection;
  const run = (action: (id: string) => Promise<void>) =>
    startTransition(() => action(connection.id));

  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
      <span className="min-w-0">
        <span className="font-medium">{person.displayName}</span>{" "}
        <span className="text-sm text-foreground/60">@{person.username}</span>
        <Streak days={streak} />
      </span>
      <span className="flex items-center gap-4">
        {kind === "received" && (
          <>
            <button
              type="button"
              className={link}
              disabled={pending}
              onClick={() => run(acceptFriendRequest)}
            >
              Accept
            </button>
            <button
              type="button"
              className={link}
              disabled={pending}
              onClick={() => run(removeConnection)}
            >
              Decline
            </button>
          </>
        )}
        {kind === "sent" && (
          <button
            type="button"
            className={link}
            disabled={pending}
            onClick={() => run(removeConnection)}
          >
            Cancel request
          </button>
        )}
        {kind === "friend" &&
          (confirming ? (
            <>
              <span className="text-sm text-foreground/70">
                Remove {person.displayName}?
              </span>
              <button
                type="button"
                className={link}
                disabled={pending}
                onClick={() => run(removeConnection)}
              >
                Remove
              </button>
              <button
                type="button"
                className={link}
                disabled={pending}
                onClick={() => setConfirming(false)}
              >
                Keep
              </button>
            </>
          ) : (
            <button
              type="button"
              className={`${link} text-foreground/60`}
              onClick={() => setConfirming(true)}
            >
              Remove friend
            </button>
          ))}
      </span>
    </li>
  );
}
