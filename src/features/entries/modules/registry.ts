import { z } from "zod";

// The sections of a day's journal. Each one is saved as a block in
// entry_blocks, with `type` = its key below and `data` = its value.
// Adding a module here needs no database change.

export const MAX_ITEMS = 3;
export const ITEM_MAX_LENGTH = 200;

// Empty strings are allowed: autosave keeps half-filled lists, and the
// position of each item matters to the person writing.
const text = (max: number) =>
  z.string().trim().max(max, `Keep it under ${max} characters.`);

const list = <T extends z.ZodType>(item: T) =>
  z.array(item).max(MAX_ITEMS, `Up to ${MAX_ITEMS} items.`);

export const priorityItem = z.strictObject({
  text: text(ITEM_MAX_LENGTH),
  done: z.boolean(),
});

type ModuleDefinition<S extends z.ZodType> = {
  label: string;
  schema: S;
  empty: z.output<S>;
};

const define = <S extends z.ZodType>(m: ModuleDefinition<S>) => m;

export const modules = {
  priority: define({
    label: "Priorities of the day",
    schema: list(priorityItem),
    empty: [],
  }),
  grateful: define({
    label: "I am grateful for",
    schema: list(text(ITEM_MAX_LENGTH)),
    empty: [],
  }),
  affirmation: define({
    label: "Daily affirmation",
    schema: text(300),
    empty: "",
  }),
  highlights: define({
    label: "Highlights of the day",
    schema: list(text(ITEM_MAX_LENGTH)),
    empty: [],
  }),
  learned: define({
    label: "What I learned today",
    schema: text(1000),
    empty: "",
  }),
  lesson: define({
    label: "Lesson and reflection",
    schema: text(2000),
    empty: "",
  }),
};

export type ModuleType = keyof typeof modules;
export type ModuleData<T extends ModuleType> = z.output<
  (typeof modules)[T]["schema"]
>;

// New users get every module, in this order. Must match the default of
// user_settings.modules in supabase/migrations/0001_init.sql.
export const DEFAULT_MODULES = Object.keys(modules) as ModuleType[];

export function isModuleType(value: unknown): value is ModuleType {
  return typeof value === "string" && Object.hasOwn(modules, value);
}

export type ParsedBlock =
  { ok: true; type: ModuleType; data: unknown } | { ok: false; error: string };

// Checks a block from the outside world (a form, a request) before saving.
export function parseBlock(type: unknown, data: unknown): ParsedBlock {
  if (!isModuleType(type)) {
    return { ok: false, error: "Unknown section." };
  }
  const result = modules[type].schema.safeParse(data);
  if (!result.success) {
    return { ok: false, error: result.error.issues[0].message };
  }
  return { ok: true, type, data: result.data };
}
