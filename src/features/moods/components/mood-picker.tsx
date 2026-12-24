"use client";

import { useId, useState } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { SaveStatus } from "@/features/entries/autosave/save-status";
import { useAutosave } from "@/features/entries/autosave/use-autosave";
import { saveMood } from "@/features/moods/actions";
import { MOODS, type MoodId } from "@/features/moods/moods";

type Props = { date: string; initial: MoodId | null };

// "How are you feeling?" Tap a mood to save it; tap it again to clear it.
// Uses the same autosave as sections: one save at a time, newest wins.
export function MoodPicker({ date, initial }: Props) {
  const [selected, setSelected] = useState(initial);
  const { status, change, retry } = useAutosave(initial, (mood) =>
    saveMood(date, mood),
  );
  const headingId = `mood-${useId()}`;

  function pick(mood: MoodId) {
    const next = selected === mood ? null : mood;
    setSelected(next);
    change(next, { now: true });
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
          const isSelected = selected === mood.id;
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

      {status.kind === "error" && (
        <p role="alert" className="text-sm text-red-500">
          {status.message}
        </p>
      )}
    </Card>
  );
}
