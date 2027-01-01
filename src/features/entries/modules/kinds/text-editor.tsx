"use client";

import { useState } from "react";
import { GrowingTextarea } from "@/components/ui/growing-textarea";
import { fieldStyles } from "./field-styles";
import type { ChangeOptions } from "./shared";
import type { TextData, text } from "./text";

type Props = {
  definition: ReturnType<typeof text>;
  labelId: string;
  initial: TextData;
  onChange: (data: TextData, options?: ChangeOptions) => void;
};

export function TextEditor({ definition, labelId, initial, onChange }: Props) {
  const [value, setValue] = useState(initial.text);

  return (
    <GrowingTextarea
      aria-labelledby={labelId}
      value={value}
      maxLength={definition.maxLength}
      rows={definition.maxLength > 500 ? 5 : 2}
      onChange={(event) => {
        setValue(event.target.value);
        onChange({ text: event.target.value });
      }}
      className={`${fieldStyles} py-3 leading-6`}
    />
  );
}
