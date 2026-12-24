import { z } from "zod";
import { type BaseOptions, limitedText, reader } from "./shared";

// One text box, e.g. an affirmation. Stored as { text: "…" }.
export type TextData = { text: string };

export function text(options: BaseOptions & { maxLength: number }) {
  const schema = z.strictObject({ text: limitedText(options.maxLength) });
  const empty: TextData = { text: "" };

  return {
    kind: "text" as const,
    label: options.label,
    retired: options.retired ?? false,
    maxLength: options.maxLength,
    schema,
    empty,
    read: reader(schema, empty),
  };
}
