import { Icon } from "@/features/navigation/icons";
import { MIN_SHOWN_STREAK } from "../feed";

// "🔥 12" after a name, from 2 days up.
export function Streak({ days }: { days: number | undefined }) {
  if (!days || days < MIN_SHOWN_STREAK) return null;
  return (
    <span
      className="ml-2 inline-flex items-center gap-0.5 align-[-2px] text-sm font-semibold whitespace-nowrap text-accent"
      title={`${days}-day streak`}
    >
      <Icon name="flame" size={14} strokeWidth={2} />
      <span aria-hidden="true">{days}</span>
      <span className="sr-only">{days}-day streak</span>
    </span>
  );
}
