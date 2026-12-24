import { z } from "zod";
import { isValidISODate } from "@/features/entries/dates";
import {
  type BaseOptions,
  ITEM_MAX_LENGTH,
  itemsLimit,
  limitedText,
  reader,
} from "./shared";

// Goals for a year, quarter or month. Stored as
// { items: [{ id, text, status, due }] }. `id` is random and never changes,
// so a daily priority can point at a goal (step 4.6) even after it's
// reworded or moved. `due` is an optional date; without one, the end of the
// period is the deadline.
export const GOAL_STATUSES = [
  "not_started",
  "in_progress",
  "done",
  "dropped",
] as const;
export type GoalStatus = (typeof GOAL_STATUSES)[number];

export const STATUS_LABELS: Record<GoalStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  done: "Done",
  dropped: "Dropped",
};

export type Goal = {
  id: string;
  text: string;
  status: GoalStatus;
  due: string | null;
};
export type GoalsData = { items: Goal[] };

export function goals(options: BaseOptions & { maxItems: number }) {
  const item = z.strictObject({
    id: z.string().regex(/^[A-Za-z0-9-]{1,64}$/, "Invalid goal id."),
    text: limitedText(ITEM_MAX_LENGTH),
    status: z.enum(GOAL_STATUSES),
    due: z
      .string()
      .refine(isValidISODate, "Due date must be a real date.")
      .nullable()
      .default(null),
  });
  const schema = z
    .strictObject({
      items: z.array(item).max(options.maxItems, itemsLimit(options.maxItems)),
    })
    .refine(
      (data) => new Set(data.items.map((g) => g.id)).size === data.items.length,
      "Each goal needs its own id.",
    )
    // A goal row you haven't written in yet isn't saved.
    .transform((data): GoalsData => ({
      items: data.items.filter((goal) => goal.text !== ""),
    }));
  const empty: GoalsData = { items: [] };
  const read = reader(schema, empty);

  return {
    kind: "goals" as const,
    label: options.label,
    retired: options.retired ?? false,
    maxItems: options.maxItems,
    maxLength: ITEM_MAX_LENGTH,
    schema,
    empty,
    read,
    isEmpty: (data: unknown) => read(data).items.length === 0,
  };
}
