import {
  type JournalDays,
  monthOf,
  shiftMonth,
  todayIn,
} from "@/features/entries/dates";
import type { SaveError } from "@/features/entries/validate-save";
import {
  type GoalPeriod,
  GOAL_PERIODS,
  isPeriodStart,
  periodStart,
} from "./periods";
import { type PeriodSection, parsePeriodBlock } from "./registry";

export type ValidPeriodSave = {
  ok: true;
  period: GoalPeriod;
  start: string;
  type: PeriodSection;
  data: unknown;
};

export const PERIOD_ERROR =
  "You can set goals from the month you joined up to next month.";

// The months whose goals you can open and edit: from the month you joined
// up to next month (so next month's, quarter's or year's goals can be set
// ahead). The database allows the same range, a little looser.
export function goalMonths(days: JournalDays, now: Date = new Date()) {
  return {
    first: monthOf(days.startDate),
    last: shiftMonth(monthOf(todayIn(days.timeZone, now)), 1),
  };
}

export function isEditablePeriod(
  period: GoalPeriod,
  start: string,
  days: JournalDays,
  now: Date = new Date(),
): boolean {
  const { first, last } = goalMonths(days, now);
  return (
    isPeriodStart(period, start) &&
    start >= periodStart(period, `${first}-01`) &&
    start <= periodStart(period, `${last}-01`)
  );
}

// Checks a save of a period's goals or review from the browser.
export function validatePeriodSave(
  input: { period: unknown; start: unknown; type: unknown; data: unknown },
  days: JournalDays,
  now: Date = new Date(),
): ValidPeriodSave | SaveError {
  const { period, start } = input;
  if (
    typeof period !== "string" ||
    !(GOAL_PERIODS as readonly string[]).includes(period) ||
    typeof start !== "string" ||
    !/^\d{4}-\d{2}-01$/.test(start) ||
    !isEditablePeriod(period as GoalPeriod, start, days, now)
  ) {
    return { ok: false, error: PERIOD_ERROR };
  }
  const block = parsePeriodBlock(period as GoalPeriod, input.type, input.data);
  if (!block.ok) return block;
  return {
    ok: true,
    period: period as GoalPeriod,
    start,
    type: block.type,
    data: block.data,
  };
}
