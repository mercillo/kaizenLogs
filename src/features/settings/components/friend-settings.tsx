"use client";

import { useId, useState, useTransition } from "react";
import { type SettingsResult, saveFriendSettings } from "../actions";

// Mood sharing and streak sharing. Each change saves straight away.
export function FriendSettings({
  initial,
}: {
  initial: { moodSharing: "ask" | "always"; shareStreak: boolean };
}) {
  const [value, setValue] = useState(initial);
  const [result, setResult] = useState<SettingsResult | null>(null);
  const [pending, startTransition] = useTransition();
  const id = useId();

  function update(next: typeof value) {
    setValue(next);
    startTransition(async () =>
      setResult(await saveFriendSettings(next.moodSharing, next.shareStreak)),
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">
          After you pick your mood
        </legend>
        {(
          [
            ["ask", "Ask me each time whether to share it"],
            ["always", "Always share it with friends"],
          ] as const
        ).map(([option, label]) => (
          <label
            key={option}
            className="flex cursor-pointer items-center gap-3 text-sm"
          >
            <input
              type="radio"
              name={`${id}-mood-sharing`}
              checked={value.moodSharing === option}
              onChange={() => update({ ...value, moodSharing: option })}
              className="size-5 cursor-pointer accent-foreground"
            />
            {label}
          </label>
        ))}
        <p className="text-sm text-foreground/60">
          Either way, you can unshare any single day.
        </p>
      </fieldset>

      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <input
          type="checkbox"
          checked={value.shareStreak}
          onChange={(event) =>
            update({ ...value, shareStreak: event.target.checked })
          }
          className="mt-0.5 size-5 cursor-pointer accent-foreground"
        />
        <span>
          <span className="font-medium">Show my streak to friends 🔥</span>
          <span className="block text-foreground/60">
            Friends see only the number of days in a row, from 2 days up. Never
            which days or what you wrote.
          </span>
        </span>
      </label>

      <p aria-live="polite" className="min-h-5 text-sm text-foreground/60">
        {pending
          ? "Saving…"
          : result?.ok
            ? "Saved ✓"
            : result
              ? result.error
              : ""}
      </p>
    </div>
  );
}
