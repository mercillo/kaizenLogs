import { Icon } from "@/features/navigation/icons";
import type { StripDay } from "../stats";

// The bold orange card: your current streak and the last 7 days.
export function StreakCard({
  streak,
  days,
  id,
}: {
  streak: number;
  days: StripDay[];
  id: string;
}) {
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-4 rounded-2xl bg-accent p-5 text-accent-ink sm:p-6"
    >
      <h2
        id={id}
        className="flex items-center gap-2 font-sans text-xs font-semibold tracking-[0.08em] uppercase"
      >
        <Icon name="flame" size={16} strokeWidth={2} />
        Current streak
      </h2>
      <p className="font-display text-5xl leading-none font-bold tracking-tight">
        {streak} {streak === 1 ? "day" : "days"}
      </p>
      {streak === 0 && (
        <p className="text-sm font-medium">
          Write anything today, even just your mood, to start one.
        </p>
      )}
      <ol aria-label="Last 7 days" className="grid grid-cols-7 gap-1.5">
        {days.map((day) => (
          <li
            key={day.date}
            className={`flex flex-col items-center gap-1.5 text-[11px] ${day.isToday ? "font-bold" : "font-semibold"}`}
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-full rounded-full bg-current ${day.counted ? "" : "opacity-30"}`}
            />
            <span aria-hidden="true">{day.initial}</span>
            <span className="sr-only">
              {day.isToday ? "Today" : day.date}:{" "}
              {day.counted ? "journaled" : "not yet"}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
