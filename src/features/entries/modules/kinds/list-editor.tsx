"use client";

import { useState } from "react";
import { GrowingTextarea } from "@/components/ui/growing-textarea";
import { fieldStyles } from "./field-styles";
import type { ChangeOptions } from "./shared";
import type { ListData, list } from "./list";

type Props = {
  definition: ReturnType<typeof list>;
  labelId: string;
  initial: ListData;
  onChange: (data: ListData, options?: ChangeOptions) => void;
};

export function ListEditor({ definition, labelId, initial, onChange }: Props) {
  // Always show every slot, so there's room to write.
  const [rows, setRows] = useState<string[]>(() =>
    Array.from(
      { length: definition.maxItems },
      (_, i) => initial.items[i] ?? "",
    ),
  );

  function updateRow(index: number, value: string) {
    const next = rows.map((row, i) => (i === index ? value : row));
    setRows(next);
    onChange({ items: next });
  }

  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-col gap-3">
      {rows.map((row, i) => (
        <GrowingTextarea
          key={i}
          singleLine
          aria-label={`${definition.label}, item ${i + 1}`}
          value={row}
          maxLength={definition.maxLength}
          onChange={(event) => updateRow(i, event.target.value)}
          className={`${fieldStyles} py-3 leading-6`}
        />
      ))}
    </div>
  );
}
