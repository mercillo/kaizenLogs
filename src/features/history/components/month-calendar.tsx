import Link from "next/link";
import { calendarWeeks, formatEntryDate } from "@/features/entries/dates";
import {
  type Feeling,
  describeFeeling,
  feelingWord,
} from "@/features/moods/moods";

type Props = {
  month: string;
  today: string;
  startDate: string;
  written: Set<string>;
  moods: Record<string, Feeling>;
};

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

// A month grid. Days that count (you wrote anything, even just a mood) are
// filled in, with your mood if you picked one. Days you can open are links;
// days before your journal began or after today are greyed out.
export function MonthCalendar({
  month,
  today,
  startDate,
  written,
  moods,
}: Props) {
  const days = calendarWeeks(month).flat();
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-card p-3 sm:p-5">
      <div
        aria-hidden="true"
        className="grid grid-cols-7 text-center text-xs font-semibold text-muted"
      >
        {WEEKDAYS.map((day, i) => (
          <span key={i}>{day}</span>
        ))}
      </div>
      <ol className="grid grid-cols-7 gap-1">
        {days.map((date, i) =>
          date ? (
            <li key={date}>
              <Day
                date={date}
                isToday={date === today}
                canOpen={date >= startDate && date <= today}
                isWritten={written.has(date)}
                mood={moods[date]}
              />
            </li>
          ) : (
            <li key={`blank-${i}`} aria-hidden="true" />
          ),
        )}
      </ol>
    </div>
  );
}

function Day({
  date,
  isToday,
  canOpen,
  isWritten,
  mood,
}: {
  date: string;
  isToday: boolean;
  canOpen: boolean;
  isWritten: boolean;
  mood: Feeling | undefined;
}) {
  const number = Number(date.slice(8));
  const emoji = mood ? describeFeeling(mood).emoji : undefined;
  const base =
    "flex aspect-square flex-col items-center justify-center gap-0.5 rounded-xl text-sm";

  if (!canOpen) {
    return <span className={`${base} text-muted/40`}>{number}</span>;
  }

  const label = [
    formatEntryDate(date),
    isToday && "today",
    isWritten ? "written" : "nothing written",
    mood && `feeling ${feelingWord(mood)}`,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Link
      href={`/day/${date}`}
      aria-label={label}
      className={`${base} focus-visible:outline-2 focus-visible:outline-offset-2 ${
        isWritten
          ? "bg-accent font-semibold text-accent-ink hover:brightness-110"
          : "hover:bg-accent-soft"
      } ${isToday ? "ring-2 ring-accent ring-offset-2 ring-offset-card" : ""}`}
    >
      <span aria-hidden="true">{number}</span>
      <span aria-hidden="true" className="h-4 text-xs leading-4">
        {emoji ?? ""}
      </span>
    </Link>
  );
}
