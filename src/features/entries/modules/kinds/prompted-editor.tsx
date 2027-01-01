"use client";

import { useState } from "react";
import { GrowingTextarea } from "@/components/ui/growing-textarea";
import {
  differentPrompt,
  promptForDate,
} from "@/features/entries/prompts/pick";
import { fieldStyles } from "./field-styles";
import type { PromptedData, prompted } from "./prompted";
import type { ChangeOptions } from "./shared";

type Props = {
  definition: ReturnType<typeof prompted>;
  labelId: string;
  date: string;
  initial: PromptedData;
  onChange: (data: PromptedData, options?: ChangeOptions) => void;
};

export function PromptedEditor({
  definition,
  labelId,
  date,
  initial,
  onChange,
}: Props) {
  const [value, setValue] = useState<PromptedData>(() => {
    // A saved answer keeps its prompt, and an old answer from before
    // prompts stays without one. Otherwise, show the day's prompt.
    if (initial.prompt || initial.text) return initial;
    const prompt = promptForDate(date, definition.prompts);
    return { ...initial, promptId: prompt.id, prompt: prompt.text };
  });

  const promptTextId = `${labelId}-prompt`;
  const source = definition.prompts.find(
    (prompt) => prompt.id === value.promptId,
  )?.source;

  function swapPrompt() {
    const prompt = differentPrompt(value.promptId, definition.prompts);
    const next = { ...value, promptId: prompt.id, prompt: prompt.text };
    setValue(next);
    // Only save if there's an answer; a prompt alone isn't worth a row.
    if (next.text.trim()) onChange(next, { now: true });
  }

  return (
    <div className="flex flex-col gap-3">
      {value.prompt && (
        <div aria-live="polite" className="flex flex-col gap-1">
          <p id={promptTextId} className="text-base">
            {value.prompt}
          </p>
          {source && (
            <p className="text-xs text-muted">
              Idea from <cite>{source.title}</cite> by {source.author}
            </p>
          )}
        </div>
      )}

      <GrowingTextarea
        aria-labelledby={value.prompt ? `${labelId} ${promptTextId}` : labelId}
        value={value.text}
        maxLength={definition.maxLength}
        rows={5}
        onChange={(event) => {
          const next = { ...value, text: event.target.value };
          setValue(next);
          onChange(next);
        }}
        className={`${fieldStyles} py-3 leading-6`}
      />

      {/* An old answer written without a prompt keeps it that way. */}
      {(value.prompt || !value.text) && (
        <button
          type="button"
          onClick={swapPrompt}
          className="cursor-pointer self-start text-sm font-semibold text-accent underline-offset-4 hover:underline"
        >
          Different prompt
        </button>
      )}
    </div>
  );
}
