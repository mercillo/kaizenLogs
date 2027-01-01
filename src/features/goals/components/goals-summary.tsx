import Link from "next/link";
import { Icon } from "@/features/navigation/icons";
import { Card } from "@/components/ui/card";
import { monthOf } from "@/features/entries/dates";
import {
  type GoalsData,
  STATUS_LABELS,
} from "@/features/entries/modules/kinds/goals";
import {
  type GoalPeriod,
  dueLabel,
  periodLabel,
} from "@/features/goals/periods";
import { RememberedDetails } from "./remembered-details";

type Props = {
  // The heading id (the page can show this twice, for phone and desktop).
  id?: string;
  date: string;
  today: string;
  periods: { period: GoalPeriod; start: string; goals: GoalsData }[];
};

// "Your goals" on the day page: the year's, quarter's and month's goals for
// that day, read-only. Collapsed until you open it, and it stays the way you
// left it, so it's there when you pick the day's priorities without
// crowding the page. Editing is on /goals.
export function GoalsSummary({
  id = "your-goals",
  date,
  today,
  periods,
}: Props) {
  const all = periods.flatMap((p) => p.goals.items);
  const done = all.filter((goal) => goal.status === "done").length;
  const editHref = `/goals?month=${monthOf(date)}`;

  return (
    <Card aria-labelledby={id}>
      <RememberedDetails
        storageKey="your-goals-collapsed"
        collapsedByDefault
        className="group flex flex-col"
      >
        <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
          <h2 id={id} className="text-lg font-semibold">
            Your goals
          </h2>
          <span className="flex items-center gap-3 text-sm text-muted">
            {all.length > 0 && (
              <span>
                {done}/{all.length} done
              </span>
            )}
            <Icon
              name="chevron"
              size={18}
              className="text-muted transition-transform group-open:rotate-180"
            />
          </span>
        </summary>

        <div className="mt-4 flex flex-col gap-4">
          {all.length === 0 && (
            <p className="text-sm text-muted">
              No goals for this month, quarter or year yet.
            </p>
          )}
          {periods
            .filter((p) => p.goals.items.length > 0)
            .map(({ period, start, goals }) => (
              <div key={period} className="flex flex-col gap-1">
                <h3 className="text-xs font-medium tracking-wide text-muted uppercase">
                  {periodLabel(period, start)}
                </h3>
                <ul className="flex flex-col gap-1 text-sm">
                  {goals.items.map((goal) => {
                    const finished =
                      goal.status === "done" || goal.status === "dropped";
                    return (
                      <li key={goal.id} className="flex flex-wrap gap-x-2">
                        <span
                          className={finished ? "text-muted line-through" : ""}
                        >
                          {goal.text}
                        </span>
                        <span className="text-muted">
                          · {STATUS_LABELS[goal.status]}
                          {goal.due &&
                            !finished &&
                            ` · ${dueLabel(today, goal.due)}`}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          <Link
            href={editHref}
            className="self-start text-sm font-semibold text-accent underline-offset-4 hover:underline"
          >
            {all.length === 0 ? "Set goals" : "Edit goals"} →
          </Link>
        </div>
      </RememberedDetails>
    </Card>
  );
}
