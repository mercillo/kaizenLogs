"use client";

import { ChecklistEditor } from "@/features/entries/modules/kinds/checklist-editor";
import { ListEditor } from "@/features/entries/modules/kinds/list-editor";
import { PromptedEditor } from "@/features/entries/modules/kinds/prompted-editor";
import { TextEditor } from "@/features/entries/modules/kinds/text-editor";
import type { ChangeOptions } from "@/features/entries/modules/kinds/shared";
import { type ModuleType, modules } from "@/features/entries/modules/registry";

type Props = {
  type: ModuleType;
  date: string;
  labelId: string;
  initial: unknown;
  onChange: (data: unknown, options?: ChangeOptions) => void;
};

// Picks the editor for a definition's kind. Each case gets correctly typed data.
// Adding a kind without a case here is a type error (see `never` below).
export function ModuleEditor({
  type,
  date,
  labelId,
  initial,
  onChange,
}: Props) {
  const definition = modules[type];
  switch (definition.kind) {
    case "checklist":
      return (
        <ChecklistEditor
          definition={definition}
          labelId={labelId}
          initial={definition.read(initial)}
          onChange={onChange}
        />
      );
    case "list":
      return (
        <ListEditor
          definition={definition}
          labelId={labelId}
          initial={definition.read(initial)}
          onChange={onChange}
        />
      );
    case "text":
      return (
        <TextEditor
          definition={definition}
          labelId={labelId}
          initial={definition.read(initial)}
          onChange={onChange}
        />
      );
    case "prompted":
      return (
        <PromptedEditor
          definition={definition}
          labelId={labelId}
          date={date}
          initial={definition.read(initial)}
          onChange={onChange}
        />
      );
    default: {
      const missing: never = definition;
      throw new Error(`No editor for ${JSON.stringify(missing)}`);
    }
  }
}
