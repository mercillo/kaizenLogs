"use client";

import { useId } from "react";
import { Card } from "@/components/ui/card";
import { periodSections } from "@/features/goals/registry";
import { Icon } from "@/features/navigation/icons";
import { PeriodBody, type PeriodBodyProps } from "./period-body";
import { RememberedDetails } from "./remembered-details";

type Props = Omit<PeriodBodyProps, "className"> & {
  title: string;
  subtitle: string | null;
  // Where collapsing is remembered; by default per kind of period.
  collapseKey?: string;
};

// One year, quarter or month on the Goals page. Collapsible; whether each
// kind of period is collapsed is remembered on this device.
export function PeriodCard({ title, subtitle, collapseKey, ...body }: Props) {
  const id = useId();
  const goals = periodSections[body.period].goals.read(body.goals).items;
  const done = goals.filter((g) => g.status === "done").length;

  return (
    <Card aria-labelledby={`${id}-title`}>
      <RememberedDetails
        storageKey={collapseKey ?? `goals-collapsed:${body.period}`}
        className="group flex flex-col"
      >
        <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
          <span className="flex flex-col">
            <h2 id={`${id}-title`} className="text-lg font-semibold">
              {title}
            </h2>
            {subtitle && <span className="text-sm text-muted">{subtitle}</span>}
          </span>
          <span className="flex items-center gap-3 text-sm text-muted">
            {goals.length > 0 && (
              <span>
                {done}/{goals.length} done
              </span>
            )}
            <Icon
              name="chevron"
              size={18}
              className="transition-transform group-open:rotate-180"
            />
          </span>
        </summary>

        <PeriodBody className="mt-4" {...body} />
      </RememberedDetails>
    </Card>
  );
}
