import { z } from "zod";
import {
  type BaseOptions,
  ITEM_MAX_LENGTH,
  MAX_ITEMS,
  dropTrailing,
  itemsLimit,
  limitedText,
  reader,
} from "./shared";

// A short list of lines, e.g. things you're grateful for.
// Stored as { items: ["…"] }.
export type ListData = { items: string[] };

export function list(
  options: BaseOptions & { maxItems?: number; maxLength?: number },
) {
  const maxItems = options.maxItems ?? MAX_ITEMS;
  const maxLength = options.maxLength ?? ITEM_MAX_LENGTH;
  const schema = z
    .strictObject({
      items: z
        .array(limitedText(maxLength))
        .max(maxItems, itemsLimit(maxItems)),
    })
    .transform((data): ListData => ({
      items: dropTrailing(data.items, (i) => i === ""),
    }));
  const empty: ListData = { items: [] };

  const read = reader(schema, empty);

  return {
    kind: "list" as const,
    label: options.label,
    retired: options.retired ?? false,
    maxItems,
    maxLength,
    schema,
    empty,
    read,
    // Nothing worth keeping: saving this deletes the section's block.
    isEmpty: (data: unknown) => read(data).items.length === 0,
  };
}
