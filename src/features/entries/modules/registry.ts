import { checklist } from "./kinds/checklist";
import { list } from "./kinds/list";
import { prompted } from "./kinds/prompted";
import { text } from "./kinds/text";
import { PROMPTS } from "@/features/entries/prompts/prompts";

// The sections of a day's journal. Each is saved as a row in entry_blocks:
// `type` = its key below, `data` = an object in its kind's shape.
//
// - A new module of an existing kind is one line here. No database change.
// - A new kind is kinds/<kind>.ts (shape + rules) and kinds/<kind>-editor.tsx
//   (how it's edited), plus a case in components/module-editor.tsx.
// - Never delete or rename a module: old days still have its data.
//   Set `retired: true` instead.
export const modules = {
  priority: checklist({ label: "Priorities of the day" }),
  grateful: list({ label: "I am grateful for" }),
  affirmation: text({ label: "Daily affirmation", maxLength: 300 }),
  highlights: list({ label: "Highlights of the day" }),
  learned: text({ label: "What I learned today", maxLength: 1000 }),
  // Was a plain text box ({ text }); old answers read as having no prompt.
  lesson: prompted({ label: "Reflection", maxLength: 2000, prompts: PROMPTS }),
};

export type ModuleType = keyof typeof modules;
export type ModuleDefinition = (typeof modules)[ModuleType];
export type Kind = ModuleDefinition["kind"];

// New users get every active module, in this order. Must match the default
// of user_settings.modules in supabase/migrations/0001_init.sql.
export const DEFAULT_MODULES = (Object.keys(modules) as ModuleType[]).filter(
  (type) => !modules[type].retired,
);

export function isModuleType(value: unknown): value is ModuleType {
  return typeof value === "string" && Object.hasOwn(modules, value);
}

export type ParsedBlock =
  { ok: true; type: ModuleType; data: unknown } | { ok: false; error: string };

// Checks a block from the outside world (a form, a request) before saving,
// and returns it cleaned up (trimmed, trailing empty rows removed).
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
