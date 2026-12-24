"use client";

import { useState } from "react";
import { fieldStyles } from "@/features/entries/modules/kinds/field-styles";
import {
  GOAL_STATUSES,
  type Goal,
  type GoalsData,
  STATUS_LABELS,
  type goals,
} from "@/features/entries/modules/kinds/goals";
import type { ChangeOptions } from "@/features/entries/modules/kinds/shared";
import { dueLabel } from "@/features/goals/periods";

type Props = {
  definition: ReturnType<typeof goals>;
  labelId: string;
  initial: GoalsData;
  today: string;
  onChange: (data: GoalsData, options?: ChangeOptions) => void;
};

const smallButton =
  "flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-foreground/15 text-sm hover:bg-foreground/5 disabled:cursor-not-allowed disabled:opacity-40";

// A list of goals: what, its status, an optional due date. Rows can be
// moved and removed. Typing saves after a pause; everything else at once.
export function GoalsEditor({
  definition,
  labelId,
  initial,
  today,
  onChange,
}: Props) {
  const [rows, setRows] = useState<Goal[]>(initial.items);

  function update(next: Goal[], options?: ChangeOptions) {
    setRows(next);
    onChange({ items: next }, options);
  }
  const patch = (id: string, change: Partial<Goal>, options?: ChangeOptions) =>
    update(
      rows.map((g) => (g.id === id ? { ...g, ...change } : g)),
      options,
    );
  const move = (index: number, by: number) => {
    const next = [...rows];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    update(next, { now: true });
  };

  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-col gap-4">
      {rows.length === 0 && (
        <p className="text-sm text-foreground/60">No goals yet.</p>
      )}
      <ol className="flex flex-col gap-4">
        {rows.map((goal, i) => {
          const n = i + 1;
          const finished = goal.status === "done" || goal.status === "dropped";
          return (
            <li key={goal.id} className="flex flex-col gap-2">
              <input
                aria-label={`Goal ${n}`}
                value={goal.text}
                maxLength={definition.maxLength}
                placeholder="What do you want to achieve?"
                onChange={(e) => patch(goal.id, { text: e.target.value })}
                className={`h-12 ${fieldStyles} ${goal.status === "dropped" ? "text-foreground/50 line-through" : ""}`}
              />
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={`Goal ${n} status`}
                  value={goal.status}
                  onChange={(e) =>
                    patch(
                      goal.id,
                      { status: e.target.value as Goal["status"] },
                      { now: true },
                    )
                  }
                  className="h-10 rounded-lg border border-foreground/20 bg-transparent px-2 text-sm"
                >
                  {GOAL_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  aria-label={`Goal ${n} due date (optional)`}
                  value={goal.due ?? ""}
                  onChange={(e) =>
                    patch(
                      goal.id,
                      { due: e.target.value || null },
                      { now: true },
                    )
                  }
                  className="h-10 rounded-lg border border-foreground/20 bg-transparent px-2 text-sm"
                />
                {goal.due && !finished && (
                  <span className="text-xs text-foreground/60">
                    {dueLabel(today, goal.due)}
                  </span>
                )}
                <span className="ml-auto flex gap-1">
                  <button
                    type="button"
                    aria-label={`Move goal ${n} up`}
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                    className={smallButton}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label={`Move goal ${n} down`}
                    disabled={i === rows.length - 1}
                    onClick={() => move(i, 1)}
                    className={smallButton}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove goal ${n}`}
                    onClick={() =>
                      update(
                        rows.filter((g) => g.id !== goal.id),
                        { now: true },
                      )
                    }
                    className={smallButton}
                  >
                    ✕
                  </button>
                </span>
              </div>
            </li>
          );
        })}
      </ol>
      {rows.length < definition.maxItems && (
        <button
          type="button"
          onClick={() =>
            setRows([
              ...rows,
              {
                id: crypto.randomUUID(),
                text: "",
                status: "not_started",
                due: null,
              },
            ])
          }
          className="cursor-pointer self-start text-sm font-medium underline underline-offset-4"
        >
          + Add a goal
        </button>
      )}
    </div>
  );
}
