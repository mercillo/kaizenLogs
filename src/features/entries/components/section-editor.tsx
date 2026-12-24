"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { saveBlock } from "@/features/entries/actions";
import { type InputKind, MAX_ITEMS } from "@/features/entries/modules/registry";

type Item = { text: string; done: boolean };
type Value = Item[] | string[] | string;

type Status =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved" }
  | { kind: "error"; message: string };

type Props = {
  date: string;
  type: string;
  label: string;
  input: InputKind;
  maxLength: number;
  initial: unknown;
};

// Lists always show MAX_ITEMS rows, so there's room to write.
function toSlots(input: InputKind, initial: unknown): Value {
  if (input === "text") return typeof initial === "string" ? initial : "";
  const saved = Array.isArray(initial) ? initial : [];
  return Array.from({ length: MAX_ITEMS }, (_, i) =>
    input === "checklist"
      ? ((saved[i] as Item | undefined) ?? { text: "", done: false })
      : ((saved[i] as string | undefined) ?? ""),
  ) as Value;
}

// What gets saved: lists without trailing empty rows.
function toSaved(input: InputKind, value: Value): Value {
  if (input === "text") return value;
  const rows = [...(value as (Item | string)[])];
  const isEmpty = (row: Item | string) =>
    typeof row === "string"
      ? row.trim() === ""
      : row.text.trim() === "" && !row.done;
  while (rows.length && isEmpty(rows[rows.length - 1])) rows.pop();
  return rows as Value;
}

const fieldStyles =
  "w-full rounded-lg border border-foreground/20 bg-transparent px-4 py-3 text-base outline-offset-2 focus-visible:outline-2";

export function SectionEditor({
  date,
  type,
  label,
  input,
  maxLength,
  initial,
}: Props) {
  const [value, setValue] = useState<Value>(() => toSlots(input, initial));
  const [lastSaved, setLastSaved] = useState(() =>
    JSON.stringify(toSaved(input, toSlots(input, initial))),
  );
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [, startTransition] = useTransition();

  const toSave = toSaved(input, value);
  const changed = JSON.stringify(toSave) !== lastSaved;
  const headingId = `section-${type}`;

  function update(next: Value) {
    setValue(next);
    if (status.kind !== "saving") setStatus({ kind: "idle" });
  }

  function save() {
    setStatus({ kind: "saving" });
    startTransition(async () => {
      const result = await saveBlock(date, type, toSave);
      if (result.ok) {
        setLastSaved(JSON.stringify(toSave));
        setStatus({ kind: "saved" });
      } else {
        setStatus({ kind: "error", message: result.error });
      }
    });
  }

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-3 rounded-xl border border-foreground/15 p-4 sm:p-5"
    >
      <h2 id={headingId} className="text-lg font-semibold">
        {label}
      </h2>

      {input === "text" && (
        <textarea
          aria-labelledby={headingId}
          value={value as string}
          maxLength={maxLength}
          rows={maxLength > 500 ? 5 : 2}
          onChange={(event) => update(event.target.value)}
          className={`${fieldStyles} resize-y`}
        />
      )}

      {input === "list" &&
        (value as string[]).map((row, i) => (
          <input
            key={i}
            aria-label={`${label}, item ${i + 1}`}
            value={row}
            maxLength={maxLength}
            onChange={(event) => {
              const next = [...(value as string[])];
              next[i] = event.target.value;
              update(next);
            }}
            className={`h-12 ${fieldStyles} py-0`}
          />
        ))}

      {input === "checklist" &&
        (value as Item[]).map((row, i) => (
          <div key={i} className="flex items-center gap-3">
            <input
              type="checkbox"
              aria-label={`Done: item ${i + 1}`}
              checked={row.done}
              onChange={(event) => {
                const next = [...(value as Item[])];
                next[i] = { ...row, done: event.target.checked };
                update(next);
              }}
              className="size-6 shrink-0 accent-foreground"
            />
            <input
              aria-label={`${label}, item ${i + 1}`}
              value={row.text}
              maxLength={maxLength}
              onChange={(event) => {
                const next = [...(value as Item[])];
                next[i] = { ...row, text: event.target.value };
                update(next);
              }}
              className={`h-12 ${fieldStyles} py-0 ${row.done ? "text-foreground/50 line-through" : ""}`}
            />
          </div>
        ))}

      <div className="flex items-center justify-between gap-3">
        <p aria-live="polite" className="text-sm text-foreground/70">
          {status.kind === "saving" && "Saving…"}
          {status.kind === "saved" && !changed && "Saved ✓"}
          {status.kind === "error" && (
            <span className="text-red-500">{status.message}</span>
          )}
        </p>
        <Button
          variant="secondary"
          onClick={save}
          disabled={!changed || status.kind === "saving"}
          className="h-10 px-4 text-sm"
        >
          Save
        </Button>
      </div>
    </section>
  );
}
