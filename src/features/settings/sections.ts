import {
  DEFAULT_MODULES,
  type ModuleType,
  isModuleType,
  modules,
} from "@/features/entries/modules/registry";

// Which sections a day shows, in order (user_settings.modules). Used by the
// welcome screen and "Customize your day".

// The sections people can pick: every one that isn't retired.
export const CHOOSABLE_SECTIONS: readonly ModuleType[] = DEFAULT_MODULES;

// Checks a list from a form: at least one section, each one choosable and
// listed once. Returns null if anything is off.
export function parseSections(value: unknown): ModuleType[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const seen = new Set<string>();
  for (const type of value) {
    if (!isModuleType(type) || modules[type].retired || seen.has(type)) {
      return null;
    }
    seen.add(type);
  }
  return value as ModuleType[];
}

// Retired sections can't be picked, but a list that already has one keeps
// it (at the end), so days that used it still show what was written.
export function keepRetired(
  chosen: ModuleType[],
  previous: readonly string[],
): ModuleType[] {
  const retired = previous.filter(
    (type): type is ModuleType =>
      isModuleType(type) && modules[type].retired === true,
  );
  return [...chosen, ...retired.filter((type) => !chosen.includes(type))];
}

// The editor's starting rows: your sections in your order (on), then the
// rest in the default order (off).
export function sectionRows(
  current: readonly string[],
): { type: ModuleType; on: boolean }[] {
  const on = current.filter(
    (type): type is ModuleType =>
      isModuleType(type) && CHOOSABLE_SECTIONS.includes(type),
  );
  const off = CHOOSABLE_SECTIONS.filter((type) => !on.includes(type));
  return [
    ...on.map((type) => ({ type, on: true })),
    ...off.map((type) => ({ type, on: false })),
  ];
}
