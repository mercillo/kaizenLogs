import { z } from "zod";
import type { Prompt } from "@/features/entries/prompts/prompts";
import { type BaseOptions, limitedText, reader } from "./shared";

// A prompt with a written answer, e.g. Reflection. Stored as
// { promptId, prompt, text }: the prompt's text is saved with the answer, so
// editing the prompt list never changes what an old answer was written to.
export type PromptedData = {
  promptId: string | null;
  prompt: string | null;
  text: string;
};

export const PROMPT_MAX_LENGTH = 300;

export function prompted(
  options: BaseOptions & { maxLength: number; prompts: readonly Prompt[] },
) {
  const schema = z.strictObject({
    // Missing on answers saved before prompts existed ({ text } only):
    // they read as having no prompt.
    promptId: z.string().max(32).nullable().default(null),
    prompt: z.string().trim().max(PROMPT_MAX_LENGTH).nullable().default(null),
    text: limitedText(options.maxLength),
  });
  const empty: PromptedData = { promptId: null, prompt: null, text: "" };

  const read = reader(schema, empty);

  return {
    kind: "prompted" as const,
    label: options.label,
    retired: options.retired ?? false,
    maxLength: options.maxLength,
    prompts: options.prompts,
    schema,
    empty,
    read,
    // Nothing worth keeping (a prompt alone doesn't count): saving this
    // deletes the section's block.
    isEmpty: (data: unknown) => read(data).text === "",
  };
}
