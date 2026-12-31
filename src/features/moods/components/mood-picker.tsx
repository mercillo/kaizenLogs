"use client";

import { useId, useState } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { SaveStatus } from "@/features/entries/autosave/save-status";
import { useAutosave } from "@/features/entries/autosave/use-autosave";
import { saveMood } from "@/features/moods/actions";
import { MOODS, type MoodId } from "@/features/moods/moods";
import type { DayMood } from "@/features/moods/queries";

type Props = {
  date: string;
  initial: DayMood;
  // From Settings: ask before sharing each day, or always share.
  sharing: "ask" | "always";
};

const link = "cursor-pointer text-sm font-medium underline underline-offset-4";

// "How are you feeling?" Tap a mood to save it; tap it again to clear it.
// Then share it with friends or keep it to yourself, for this day only.
// Uses the same autosave as sections: one save at a time, newest wins.
export function MoodPicker({ date, initial, sharing }: Props) {
  const [value, setValue] = useState<DayMood>(initial);
  // "Share with friends?" is asked once per pick; a mood saved earlier has
  // already been answered.
  const [answered, setAnswered] = useState(initial.mood !== null);
  const { status, change, retry } = useAutosave(initial, (next) =>
    saveMood(date, next),
  );
  const headingId = `mood-${useId()}`;

  function save(next: DayMood) {
    setValue(next);
    change(next, { now: true });
  }

  function pick(mood: MoodId) {
    if (value.mood === mood) {
      save({ mood: null, shared: false });
      return;
    }
    // Changing today's mood keeps today's choice; a first pick follows the
    // setting.
    const shared = value.mood !== null ? value.shared : sharing === "always";
    setAnswered(value.mood !== null || sharing === "always");
    save({ mood, shared });
  }

  function share(shared: boolean) {
    setAnswered(true);
    save({ ...value, shared });
  }

  return (
    <Card aria-labelledby={headingId}>
      <CardHeader>
        <h2 id={headingId} className="text-lg font-semibold">
          How are you feeling?
        </h2>
        <SaveStatus status={status} onRetry={retry} />
      </CardHeader>

      <div
        role="group"
        aria-labelledby={headingId}
        className="grid grid-cols-4 gap-2"
      >
        {MOODS.map((mood) => {
          const isSelected = value.mood === mood.id;
          return (
            <button
              key={mood.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => pick(mood.id)}
              className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border px-1 py-2 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
                isSelected
                  ? "border-foreground bg-foreground text-background"
                  : "border-foreground/15 hover:bg-foreground/5"
              }`}
            >
              <span aria-hidden="true" className="text-2xl leading-none">
                {mood.emoji}
              </span>
              {mood.label}
            </button>
          );
        })}
      </div>

      {value.mood !== null &&
        (!answered && !value.shared ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-foreground/5 px-3 py-2">
            <span className="text-sm">Share with friends?</span>
            <button type="button" className={link} onClick={() => share(true)}>
              Share
            </button>
            <button
              type="button"
              className={`${link} text-foreground/70`}
              onClick={() => share(false)}
            >
              Not today
            </button>
          </div>
        ) : (
          <p className="flex flex-wrap items-center gap-x-3 text-sm text-foreground/70">
            {value.shared ? "Shared with friends" : "Only you can see this"}
            <button
              type="button"
              className={link}
              onClick={() => share(!value.shared)}
            >
              {value.shared ? "Unshare" : "Share with friends"}
            </button>
          </p>
        ))}

      {status.kind === "error" && (
        <p role="alert" className="text-sm text-red-500">
          {status.message}
        </p>
      )}
    </Card>
  );
}
