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

// A short list with a checkbox per item, e.g. priorities.
// Stored as { items: [{ text, done }] }.
export type ChecklistItem = { text: string; done: boolean };
export type ChecklistData = { items: ChecklistItem[] };

export function checklist(
  options: BaseOptions & { maxItems?: number; maxLength?: number },
) {
  const maxItems = options.maxItems ?? MAX_ITEMS;
  const maxLength = options.maxLength ?? ITEM_MAX_LENGTH;
  const item = z.strictObject({
    text: limitedText(maxLength),
    done: z.boolean(),
  });
  const schema = z
    .strictObject({ items: z.array(item).max(maxItems, itemsLimit(maxItems)) })
    .transform((data): ChecklistData => ({
      items: dropTrailing(data.items, (i) => i.text === "" && !i.done),
    }));
  const empty: ChecklistData = { items: [] };

  const read = reader(schema, empty);

  return {
    kind: "checklist" as const,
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
