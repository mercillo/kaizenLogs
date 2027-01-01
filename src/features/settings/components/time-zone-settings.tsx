"use client";

import { useId, useState, useSyncExternalStore, useTransition } from "react";
import { type SettingsResult, saveTimeZone } from "../actions";

// This device's time zone, read only in the browser (null on the server,
// so the first render matches).
const noSubscribe = () => () => {};
const deviceZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const noZone = () => null;

// "America/Los_Angeles" -> "America / Los Angeles"
const readable = (zone: string) =>
  zone.replaceAll("_", " ").replaceAll("/", " / ");

// Which day "today" is. Saves as soon as you pick one.
export function TimeZoneSettings({
  initial,
  zones,
}: {
  initial: string;
  zones: string[];
}) {
  const [zone, setZone] = useState(initial);
  const [result, setResult] = useState<SettingsResult | null>(null);
  const [pending, startTransition] = useTransition();
  const device = useSyncExternalStore(noSubscribe, deviceZone, noZone);
  const id = useId();
  const options = zones.includes(zone) ? zones : [zone, ...zones];

  function update(next: string) {
    setZone(next);
    startTransition(async () => setResult(await saveTimeZone(next)));
  }

  return (
    <div className="flex flex-col gap-3">
      <label htmlFor={`${id}-zone`} className="text-sm font-medium">
        Time zone
      </label>
      <select
        id={`${id}-zone`}
        value={zone}
        onChange={(event) => update(event.target.value)}
        className="h-12 w-full rounded-lg border border-foreground/20 bg-background px-3 text-base"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {readable(option)}
          </option>
        ))}
      </select>
      {device && device !== zone && (
        <button
          type="button"
          onClick={() => update(device)}
          className="cursor-pointer self-start text-left text-sm font-medium underline underline-offset-4"
        >
          Use this device&apos;s time zone ({readable(device)})
        </button>
      )}
      <p className="text-sm text-foreground/60">
        Decides when a new day starts in your journal. Days you&apos;ve already
        written stay as they are.
      </p>
      <p aria-live="polite" className="min-h-5 text-sm text-foreground/60">
        {pending
          ? "Saving…"
          : result?.ok
            ? "Saved ✓"
            : result
              ? result.error
              : ""}
      </p>
    </div>
  );
}
