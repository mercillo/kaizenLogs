"use client";

import { useId, useState, useTransition } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { type ModuleType, modules } from "@/features/entries/modules/registry";
import type { SettingsResult } from "../actions";
import { sectionRows } from "../sections";

// Turn sections on or off and put them in order. Shared by the welcome
// screen and "Customize your day"; `onSave` decides what saving means.
export function SectionsEditor({
  current,
  onSave,
  submitLabel,
}: {
  current: readonly string[];
  onSave: (sections: ModuleType[]) => Promise<SettingsResult>;
  submitLabel: string;
}) {
  const [rows, setRows] = useState(() => sectionRows(current));
  const [result, setResult] = useState<SettingsResult | null>(null);
  const [pending, startTransition] = useTransition();
  const id = useId();
  const chosen = rows.filter((row) => row.on).map((row) => row.type);

  function update(next: typeof rows) {
    setRows(next);
    setResult(null);
  }
  function move(index: number, by: -1 | 1) {
    const next = [...rows];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    update(next);
  }

  return (
    <div className="flex flex-col gap-4">
      <ol className="flex flex-col gap-2">
        {rows.map((row, index) => {
          const label = modules[row.type].label;
          const checkboxId = `${id}-${row.type}`;
          return (
            <li
              key={row.type}
              className="flex items-center gap-3 rounded-lg border border-foreground/10 px-3 py-2"
            >
              <input
                id={checkboxId}
                type="checkbox"
                checked={row.on}
                onChange={(event) =>
                  update(
                    rows.map((r) =>
                      r.type === row.type
                        ? { ...r, on: event.target.checked }
                        : r,
                    ),
                  )
                }
                className="size-5 cursor-pointer accent-foreground"
              />
              <label
                htmlFor={checkboxId}
                className={`flex-1 cursor-pointer ${row.on ? "" : "text-foreground/60"}`}
              >
                {label}
              </label>
              <button
                type="button"
                onClick={() => move(index, -1)}
                disabled={index === 0}
                aria-label={`Move ${label} up`}
                className="size-9 cursor-pointer rounded-md hover:bg-foreground/5 disabled:cursor-default disabled:opacity-30"
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => move(index, 1)}
                disabled={index === rows.length - 1}
                aria-label={`Move ${label} down`}
                className="size-9 cursor-pointer rounded-md hover:bg-foreground/5 disabled:cursor-default disabled:opacity-30"
              >
                ↓
              </button>
            </li>
          );
        })}
      </ol>

      <p className="text-sm text-foreground/60">
        Turning a section off only hides it. Anything you wrote in it stays, and
        comes back if you turn it on again. Mood, the quote and your goals
        always show.
      </p>

      {result && !result.ok && <Alert tone="error">{result.error}</Alert>}
      {result?.ok && <Alert tone="success">Saved.</Alert>}

      <Button
        type="button"
        disabled={pending || chosen.length === 0}
        onClick={() =>
          startTransition(async () => setResult(await onSave(chosen)))
        }
        className="w-full sm:w-auto sm:self-start"
      >
        {pending
          ? "Saving…"
          : chosen.length === 0
            ? "Pick at least one section"
            : submitLabel}
      </Button>
    </div>
  );
}
