"use client";

import Link from "next/link";
import { useId } from "react";
import { SaveStatus } from "@/features/entries/autosave/save-status";
import { useAutosave } from "@/features/entries/autosave/use-autosave";
import type { GoalsData } from "@/features/entries/modules/kinds/goals";
import { TextEditor } from "@/features/entries/modules/kinds/text-editor";
import type { TextData } from "@/features/entries/modules/kinds/text";
import { savePeriodBlock } from "@/features/goals/actions";
import type { GoalPeriod } from "@/features/goals/periods";
import { periodSections } from "@/features/goals/registry";
import { GoalsEditor } from "./goals-editor";

export type PeriodBodyProps = {
  period: GoalPeriod;
  start: string;
  today: string;
  goals: unknown;
  review: unknown;
  // e.g. "Set January's goals" on a review.
  next?: { href: string; label: string };
  className?: string;
};

// The inside of one year, quarter or month: its goals and a "How did it
// go?" review, each autosaved. Used by the Goals page cards and the
// "Time to review" card on Today.
export function PeriodBody({
  period,
  start,
  today,
  goals,
  review,
  next,
  className = "",
}: PeriodBodyProps) {
  const sections = periodSections[period];
  const id = useId();
  const initialGoals = sections.goals.read(goals);
  const initialReview = sections.review.read(review);
  const goalsSave = useAutosave<GoalsData>(initialGoals, (data) =>
    savePeriodBlock(period, start, "goals", data),
  );
  const reviewSave = useAutosave<TextData>(initialReview, (data) =>
    savePeriodBlock(period, start, "review", data),
  );

  return (
    <div
      className={`flex flex-col gap-6 ${className}`}
      onBlur={() => {
        void goalsSave.flush();
        void reviewSave.flush();
      }}
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h3 id={`${id}-goals`} className="font-semibold">
            Goals
          </h3>
          <SaveStatus status={goalsSave.status} onRetry={goalsSave.retry} />
        </div>
        <GoalsEditor
          definition={sections.goals}
          labelId={`${id}-goals`}
          initial={initialGoals}
          today={today}
          onChange={(data, options) => {
            const parsed = sections.goals.schema.safeParse(data);
            goalsSave.change(parsed.success ? parsed.data : data, options);
          }}
        />
        {goalsSave.status.kind === "error" && (
          <p role="alert" className="text-sm text-danger">
            {goalsSave.status.message}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h3 id={`${id}-review`} className="font-semibold">
            {sections.review.label}
          </h3>
          <SaveStatus status={reviewSave.status} onRetry={reviewSave.retry} />
        </div>
        <TextEditor
          definition={sections.review}
          labelId={`${id}-review`}
          initial={initialReview}
          onChange={(data) => {
            const parsed = sections.review.schema.safeParse(data);
            reviewSave.change(parsed.success ? parsed.data : data);
          }}
        />
        {reviewSave.status.kind === "error" && (
          <p role="alert" className="text-sm text-danger">
            {reviewSave.status.message}
          </p>
        )}
      </div>

      {next && (
        <Link
          href={next.href}
          className="self-start text-sm font-semibold text-accent underline-offset-4 hover:underline"
        >
          {next.label} →
        </Link>
      )}
    </div>
  );
}
