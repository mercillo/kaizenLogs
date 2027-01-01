"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Card } from "@/components/ui/card";
import { Icon } from "@/features/navigation/icons";
import { PeriodBody, type PeriodBodyProps } from "./period-body";
import { RememberedDetails } from "./remembered-details";

export type ReviewItem = Omit<PeriodBodyProps, "today" | "className"> & {
  // "December 2026", "Q4 2026", "2026", for the title
  label: string;
  // "December", "Q4", "2026", for the tab
  tab: string;
};

type Props = {
  reviews: ReviewItem[];
  // Whether these periods have already ended (the first days of the next
  // one) or are ending (their last days). They're always all one or the
  // other, since shorter periods end with the longer ones.
  ended: boolean;
  today: string;
};

// Today's one "Time to review" card: every year, quarter or month that is
// ending or just ended, as tabs (shortest first), instead of a card each.
export function ReviewCard({ reviews, ended, today }: Props) {
  const id = useId();
  const [selected, setSelected] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  if (reviews.length === 0) return null;

  const names = new Intl.ListFormat("en-US", { type: "conjunction" }).format(
    reviews.map((r) => r.label),
  );
  const current = Math.min(selected, reviews.length - 1);

  // Arrow keys move between tabs, as screen reader users expect.
  function onKeyDown(event: KeyboardEvent) {
    const last = reviews.length - 1;
    const to =
      event.key === "ArrowRight"
        ? current === last
          ? 0
          : current + 1
        : event.key === "ArrowLeft"
          ? current === 0
            ? last
            : current - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
    if (to === null) return;
    event.preventDefault();
    setSelected(to);
    tabs.current[to]?.focus();
  }

  return (
    <Card aria-labelledby={`${id}-title`}>
      <RememberedDetails
        storageKey={`review-collapsed:${reviews.map((r) => `${r.period}:${r.start}`).join(",")}`}
        className="group flex flex-col"
      >
        <summary className="flex cursor-pointer list-none items-start justify-between gap-3 [&::-webkit-details-marker]:hidden">
          <span className="flex flex-col gap-1">
            <span className="text-xs font-semibold tracking-[0.12em] text-accent uppercase">
              Time to review
            </span>
            <h2 id={`${id}-title`} className="text-lg font-semibold">
              {names} {ended ? "just ended" : "ending soon"}
            </h2>
            <span className="text-sm text-muted">
              Look back on your goals and say how it went.
            </span>
          </span>
          <Icon
            name="chevron"
            size={18}
            className="mt-1 shrink-0 text-muted transition-transform group-open:rotate-180"
          />
        </summary>

        {reviews.length > 1 && (
          <div
            role="tablist"
            aria-label="Period to review"
            onKeyDown={onKeyDown}
            className="mt-4 flex gap-1 rounded-xl bg-background p-1"
          >
            {reviews.map((review, i) => (
              <button
                key={`${review.period}:${review.start}`}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`${id}-tab-${i}`}
                aria-selected={i === current}
                aria-controls={`${id}-panel-${i}`}
                tabIndex={i === current ? 0 : -1}
                onClick={() => setSelected(i)}
                className={`min-h-10 flex-1 rounded-lg px-2 text-sm font-semibold transition-colors ${
                  i === current
                    ? "bg-accent text-accent-ink"
                    : "text-muted hover:text-foreground"
                }`}
              >
                {review.tab}
              </button>
            ))}
          </div>
        )}

        {/* Every period stays mounted, so switching tabs never loses
            unsaved typing. */}
        {reviews.map((review, i) => (
          <div
            key={`${review.period}:${review.start}`}
            {...(reviews.length > 1 && {
              role: "tabpanel",
              id: `${id}-panel-${i}`,
              "aria-labelledby": `${id}-tab-${i}`,
            })}
            hidden={i !== current}
          >
            <PeriodBody
              className="mt-5"
              today={today}
              period={review.period}
              start={review.start}
              goals={review.goals}
              review={review.review}
              next={review.next}
            />
          </div>
        ))}
      </RememberedDetails>
    </Card>
  );
}
