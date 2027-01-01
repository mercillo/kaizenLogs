"use client";

import { useSyncExternalStore } from "react";
import { Icon, type IconName } from "@/features/navigation/icons";
import { readTheme, setTheme, subscribeTheme, type Theme } from "./theme";

const OPTIONS: { value: Theme; label: string; icon: IconName }[] = [
  { value: "light", label: "Light", icon: "sun" },
  { value: "dark", label: "Dark", icon: "moon" },
];

// Light / Dark. The one on screen is marked: the device's setting until
// someone taps one. `compact` shows icons only (top bar); otherwise icons
// with words (Settings). The server can't know it, so nothing is marked
// until the browser reads it.
export function ThemeSwitch({ compact = false }: { compact?: boolean }) {
  const current = useSyncExternalStore(subscribeTheme, readTheme, () => null);

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className={`inline-flex gap-1 rounded-xl border border-line bg-card p-1 ${compact ? "" : "w-full sm:w-auto"}`}
    >
      {OPTIONS.map(({ value, label, icon }) => {
        const on = current === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={compact ? label : undefined}
            title={compact ? label : undefined}
            onClick={() => setTheme(value)}
            className={`inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors ${compact ? "w-10 px-0" : "flex-1 sm:flex-none"} ${on ? "bg-background text-foreground shadow-sm" : "text-muted hover:text-foreground"}`}
          >
            <Icon name={icon} size={18} />
            {!compact && <span>{label}</span>}
          </button>
        );
      })}
    </div>
  );
}
