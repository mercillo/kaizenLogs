"use client";

import { useState } from "react";
import type { ChecklistData, ChecklistItem, checklist } from "./checklist";
import { fieldStyles } from "./field-styles";
import type { ChangeOptions } from "./shared";

type Props = {
  definition: ReturnType<typeof checklist>;
  labelId: string;
  initial: ChecklistData;
  onChange: (data: ChecklistData, options?: ChangeOptions) => void;
};

const emptyRow: ChecklistItem = { text: "", done: false };

export function ChecklistEditor({
  definition,
  labelId,
  initial,
  onChange,
}: Props) {
  // Always show every slot, so there's room to write.
  const [rows, setRows] = useState<ChecklistItem[]>(() =>
    Array.from(
      { length: definition.maxItems },
      (_, i) => initial.items[i] ?? emptyRow,
    ),
  );

  function updateRow(
    index: number,
    patch: Partial<ChecklistItem>,
    options?: ChangeOptions,
  ) {
    const next = rows.map((row, i) =>
      i === index ? { ...row, ...patch } : row,
    );
    setRows(next);
    onChange({ items: next }, options);
  }

  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-col gap-3">
      {rows.map((row, i) => (
        <div key={i} className="flex items-center gap-3">
          <input
            type="checkbox"
            aria-label={`Done: item ${i + 1}`}
            checked={row.done}
            onChange={(event) =>
              updateRow(i, { done: event.target.checked }, { now: true })
            }
            className="size-6 shrink-0 accent-foreground"
          />
          <input
            aria-label={`${definition.label}, item ${i + 1}`}
            value={row.text}
            maxLength={definition.maxLength}
            onChange={(event) => updateRow(i, { text: event.target.value })}
            className={`h-12 ${fieldStyles} ${row.done ? "text-foreground/50 line-through" : ""}`}
          />
        </div>
      ))}
    </div>
  );
}
