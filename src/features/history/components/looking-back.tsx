import Link from "next/link";
import { Card, CardHeader } from "@/components/ui/card";
import { formatEntryDate } from "@/features/entries/dates";
import type { ChecklistData } from "@/features/entries/modules/kinds/checklist";
import type { ListData } from "@/features/entries/modules/kinds/list";
import { modules } from "@/features/entries/modules/registry";
import type { LookBack } from "@/features/history/looking-back";

export type LookBackDay = LookBack & {
  priority?: ChecklistData;
  highlights?: ListData;
};

// What you planned and what stood out on earlier days. Read-only; each day
// links to its page. Days with nothing to show are left out; when none have
// anything yet, the card says what will appear here.
export function LookingBack({ days }: { days: LookBackDay[] }) {
  const shown = days
    .map((day) => ({
      ...day,
      priorities: day.priority?.items.filter((item) => item.text) ?? [],
      highlights: day.highlights?.items.filter(Boolean) ?? [],
    }))
    .filter((day) => day.priorities.length > 0 || day.highlights.length > 0);
  return (
    <Card aria-labelledby="looking-back">
      <CardHeader>
        <h2 id="looking-back" className="text-lg font-semibold">
          Looking back
        </h2>
      </CardHeader>

      {shown.length === 0 && (
        <p className="text-sm text-foreground/70">
          Write today&apos;s priorities or highlights, and in a week you&apos;ll
          see them here. A month, three months and a year from now too.
        </p>
      )}

      <ol className="flex flex-col gap-5 empty:hidden">
        {shown.map((day) => (
          <li key={day.label} className="flex flex-col gap-2">
            <Link
              href={`/day/${day.date}`}
              className="self-start text-sm font-medium underline-offset-4 hover:underline"
            >
              {day.label}{" "}
              <span className="font-normal text-foreground/60">
                · {formatEntryDate(day.date)}
              </span>
            </Link>

            {day.priorities.length > 0 && (
              <div className="flex flex-col gap-1">
                <h3 className="text-xs font-medium tracking-wide text-foreground/60 uppercase">
                  {modules.priority.label}
                </h3>
                <ul className="flex flex-col gap-1 text-sm">
                  {day.priorities.map((item, i) => (
                    <li key={i} className="flex gap-2">
                      <span aria-hidden="true">{item.done ? "✓" : "○"}</span>
                      <span
                        className={
                          item.done ? "text-foreground/60 line-through" : ""
                        }
                      >
                        <span className="sr-only">
                          {item.done ? "Done: " : "Not done: "}
                        </span>
                        {item.text}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {day.highlights.length > 0 && (
              <div className="flex flex-col gap-1">
                <h3 className="text-xs font-medium tracking-wide text-foreground/60 uppercase">
                  {modules.highlights.label}
                </h3>
                <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
                  {day.highlights.map((text, i) => (
                    <li key={i}>{text}</li>
                  ))}
                </ul>
              </div>
            )}
          </li>
        ))}
      </ol>
    </Card>
  );
}
