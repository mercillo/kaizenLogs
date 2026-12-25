"use client";

import Link from "next/link";
import { useId } from "react";
import { Card } from "@/components/ui/card";
import { SaveStatus } from "@/features/entries/autosave/save-status";
import { useAutosave } from "@/features/entries/autosave/use-autosave";
import type { GoalsData } from "@/features/entries/modules/kinds/goals";
import { TextEditor } from "@/features/entries/modules/kinds/text-editor";
import type { TextData } from "@/features/entries/modules/kinds/text";
import { savePeriodBlock } from "@/features/goals/actions";
import type { GoalPeriod } from "@/features/goals/periods";
import { periodSections } from "@/features/goals/registry";
import { GoalsEditor } from "./goals-editor";
import { RememberedDetails } from "./remembered-details";

type Props = {
  period: GoalPeriod;
  start: string;
  title: string;
  subtitle: string | null;
  today: string;
  goals: unknown;
  review: unknown;
  // Where collapsing is remembered; by default per kind of period.
  collapseKey?: string;
  // e.g. "Set January's goals" on a review card.
  next?: { href: string; label: string };
};

// One year, quarter or month: its goals and a "How did it go?" review, each
// autosaved. Collapsible; whether each kind of period is collapsed is
// remembered on this device.
export function PeriodCard({
  period,
  start,
  title,
  subtitle,
  today,
  goals,
  review,
  collapseKey,
  next,
}: Props) {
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
  const done = initialGoals.items.filter((g) => g.status === "done").length;

  return (
    <Card aria-labelledby={`${id}-title`}>
      <RememberedDetails
        storageKey={collapseKey ?? `goals-collapsed:${period}`}
        className="group flex flex-col"
      >
        <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
          <span className="flex flex-col">
            <h2 id={`${id}-title`} className="text-lg font-semibold">
              {title}
            </h2>
            {subtitle && (
              <span className="text-sm text-foreground/60">{subtitle}</span>
            )}
          </span>
          <span className="flex items-center gap-3 text-sm text-foreground/60">
            {initialGoals.items.length > 0 && (
              <span>
                {done}/{initialGoals.items.length} done
              </span>
            )}
            <span
              aria-hidden="true"
              className="transition-transform group-open:rotate-180"
            >
              ▾
            </span>
          </span>
        </summary>

        <div
          className="mt-4 flex flex-col gap-6"
          onBlur={() => {
            void goalsSave.flush();
            void reviewSave.flush();
          }}
        >
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <h3 id={`${id}-goals`} className="font-medium">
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
              <p role="alert" className="text-sm text-red-500">
                {goalsSave.status.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <h3 id={`${id}-review`} className="font-medium">
                {sections.review.label}
              </h3>
              <SaveStatus
                status={reviewSave.status}
                onRetry={reviewSave.retry}
              />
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
              <p role="alert" className="text-sm text-red-500">
                {reviewSave.status.message}
              </p>
            )}
          </div>

          {next && (
            <Link
              href={next.href}
              className="self-start text-sm font-medium underline underline-offset-4"
            >
              {next.label} →
            </Link>
          )}
        </div>
      </RememberedDetails>
    </Card>
  );
}
