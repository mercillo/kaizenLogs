import type { AutosaveStatus } from "./autosaver";

// The small status in a card's header: Saving… / Saved ✓ / Couldn't save · Retry.
export function SaveStatus({
  status,
  onRetry,
}: {
  status: AutosaveStatus;
  onRetry: () => void;
}) {
  return (
    <p aria-live="polite" className="shrink-0 text-sm text-foreground/60">
      {(status.kind === "pending" || status.kind === "saving") && "Saving…"}
      {status.kind === "saved" && "Saved ✓"}
      {status.kind === "error" && (
        <span className="text-red-500">
          Couldn&apos;t save ·{" "}
          <button
            type="button"
            onClick={onRetry}
            className="cursor-pointer font-medium underline underline-offset-2"
          >
            Retry
          </button>
        </span>
      )}
    </p>
  );
}
