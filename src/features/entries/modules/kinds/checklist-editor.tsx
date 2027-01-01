"use client";

import { useState } from "react";
import { GrowingTextarea } from "@/components/ui/growing-textarea";
import { Icon } from "@/features/navigation/icons";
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
        <div key={i} className="flex items-start gap-3">
          {/* A round check: the real checkbox, restyled, with a tick on top. */}
          <span className="relative mt-3.5 grid size-6 shrink-0 place-items-center">
            <input
              type="checkbox"
              aria-label={`Done: item ${i + 1}`}
              checked={row.done}
              onChange={(event) =>
                updateRow(i, { done: event.target.checked }, { now: true })
              }
              className="peer size-6 cursor-pointer appearance-none rounded-full border-2 border-line bg-field transition-colors checked:border-accent checked:bg-accent"
            />
            <Icon
              name="check"
              size={14}
              strokeWidth={2.8}
              className="pointer-events-none absolute hidden text-accent-ink peer-checked:block"
            />
          </span>
          <GrowingTextarea
            singleLine
            aria-label={`${definition.label}, item ${i + 1}`}
            value={row.text}
            maxLength={definition.maxLength}
            onChange={(event) => updateRow(i, { text: event.target.value })}
            className={`${fieldStyles} py-3 leading-6 ${row.done ? "text-muted line-through" : ""}`}
          />
        </div>
      ))}
    </div>
  );
}
