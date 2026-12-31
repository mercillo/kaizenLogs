import { MIN_SHOWN_STREAK } from "../feed";

// "🔥 12" after a name, from 2 days up.
export function Streak({ days }: { days: number | undefined }) {
  if (!days || days < MIN_SHOWN_STREAK) return null;
  return (
    <span
      className="ml-2 whitespace-nowrap text-sm text-foreground/70"
      title={`${days}-day streak`}
    >
      <span aria-hidden="true">🔥 {days}</span>
      <span className="sr-only">{days}-day streak</span>
    </span>
  );
}
