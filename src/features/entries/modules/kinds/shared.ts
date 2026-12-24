import { z } from "zod";

// Defaults shared by the list-like kinds.
export const MAX_ITEMS = 3;
export const ITEM_MAX_LENGTH = 200;

// Trimmed text with a limit. Empty strings are allowed: autosave keeps
// half-filled lists, and the position of each item matters to the writer.
export const limitedText = (max: number) =>
  z.string().trim().max(max, `Keep it under ${max} characters.`);

export const itemsLimit = (max: number) => `Up to ${max} items.`;

// Removes empty rows from the end of a list, so three slots on the page
// with one filled in save as one item.
export function dropTrailing<T>(
  items: T[],
  isEmpty: (item: T) => boolean,
): T[] {
  let end = items.length;
  while (end > 0 && isEmpty(items[end - 1])) end--;
  return items.slice(0, end);
}

// Passed by an editor with a change. `now` asks to save without waiting
// for typing to stop, e.g. when a box is ticked.
export type ChangeOptions = { now?: boolean };

// Options every module accepts.
export type BaseOptions = {
  label: string;
  // A retired module stops appearing on new days, but days that already
  // have it still show it. Modules are retired, never deleted.
  retired?: boolean;
};

// Turns stored data back into a module's shape, or its empty value if it
// doesn't fit (for example after a limit changed).
export function reader<S extends z.ZodType>(schema: S, empty: z.output<S>) {
  return (value: unknown): z.output<S> => {
    const result = schema.safeParse(value);
    return result.success ? result.data : empty;
  };
}
