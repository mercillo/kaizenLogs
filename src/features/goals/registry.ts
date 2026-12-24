import { goals } from "@/features/entries/modules/kinds/goals";
import { text } from "@/features/entries/modules/kinds/text";
import type { GoalPeriod } from "./periods";

// What a year, quarter or month holds: its goals and a review. Like the day
// modules, each is a block on that period's entry. Never rename a key.
const review = text({ label: "How did it go?", maxLength: 2000 });

export const periodSections = {
  year: { goals: goals({ label: "Goals", maxItems: 10 }), review },
  quarter: { goals: goals({ label: "Goals", maxItems: 5 }), review },
  month: { goals: goals({ label: "Goals", maxItems: 5 }), review },
} satisfies Record<GoalPeriod, object>;

export type PeriodSection = "goals" | "review";

export function isPeriodSection(value: unknown): value is PeriodSection {
  return value === "goals" || value === "review";
}

export type ParsedPeriodBlock =
  | { ok: true; type: PeriodSection; data: unknown }
  | { ok: false; error: string };

export function parsePeriodBlock(
  period: GoalPeriod,
  type: unknown,
  data: unknown,
): ParsedPeriodBlock {
  if (!isPeriodSection(type)) return { ok: false, error: "Unknown section." };
  const result = periodSections[period][type].schema.safeParse(data);
  if (!result.success) {
    return { ok: false, error: result.error.issues[0].message };
  }
  return { ok: true, type, data: result.data };
}
