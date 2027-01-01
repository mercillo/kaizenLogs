// The "—— or ——" line between Google and the email form.
export function OrDivider() {
  return (
    <div
      className="flex items-center gap-3 text-sm text-muted"
      aria-hidden="true"
    >
      <span className="h-px flex-1 bg-line" />
      or
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}
