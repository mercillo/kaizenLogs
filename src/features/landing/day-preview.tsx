import { MOODS } from "@/features/moods/moods";
import { Icon } from "@/features/navigation/icons";

// A still picture of a day in the app, drawn with the app's own styles, for
// the landing page. Screen readers get one label instead of the pieces.
export function DayPreview() {
  const priorities = [
    { text: "Morning walk", done: true },
    { text: "Finish the project draft", done: true },
    { text: "Call Mom", done: false },
  ];
  return (
    <div
      role="img"
      aria-label="A day in KaizenLogs: a 12-day streak, today's mood and three priorities."
      className="mx-auto flex w-full max-w-sm flex-col gap-3 rounded-[2rem] border border-line bg-background p-4 shadow-2xl shadow-accent/10"
    >
      <div className="flex flex-col gap-1 px-1 pt-1">
        <span className="text-[10px] font-semibold tracking-[0.12em] text-muted uppercase">
          Friday · Today
        </span>
        <span className="font-display text-3xl leading-none font-bold tracking-tight">
          January 1
        </span>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl bg-accent p-4 text-accent-ink">
        <span className="flex items-center gap-1.5 text-xs font-semibold">
          <Icon name="flame" size={14} />
          Current streak
        </span>
        <span className="font-display text-4xl leading-none font-bold">
          12 days
        </span>
        <span className="flex gap-1.5">
          {[1, 1, 1, 1, 1, 1, 0].map((on, i) => (
            <span
              key={i}
              className={`h-1.5 flex-1 rounded-full bg-accent-ink ${on ? "" : "opacity-30"}`}
            />
          ))}
        </span>
      </div>

      <div className="flex flex-col gap-2 rounded-2xl bg-card p-4">
        <span className="text-sm font-semibold">How are you feeling?</span>
        <span className="grid grid-cols-4 gap-1.5">
          {MOODS.slice(0, 4).map((mood) => (
            <span
              key={mood.id}
              className={`flex flex-col items-center gap-0.5 rounded-xl border py-2 text-[11px] font-medium ${
                mood.id === "calm"
                  ? "border-accent bg-accent text-accent-ink"
                  : "border-line bg-field"
              }`}
            >
              <span className="text-lg leading-none">{mood.emoji}</span>
              {mood.label}
            </span>
          ))}
        </span>
      </div>

      <div className="flex flex-col gap-2 rounded-2xl bg-card p-4">
        <span className="text-sm font-semibold">Priorities of the day</span>
        {priorities.map((p) => (
          <span key={p.text} className="flex items-center gap-2.5 text-sm">
            <span
              className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${
                p.done
                  ? "border-accent bg-accent text-accent-ink"
                  : "border-line bg-field"
              }`}
            >
              {p.done && <Icon name="check" size={12} strokeWidth={3} />}
            </span>
            <span className={p.done ? "text-muted line-through" : ""}>
              {p.text}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
