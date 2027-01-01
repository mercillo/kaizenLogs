import Link from "next/link";

// The three-bar mark (same as the app icon) and the name.
export function Logo({ href = "/today" }: { href?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center gap-2.5 font-display text-lg font-bold tracking-tight"
    >
      <span
        aria-hidden="true"
        className="flex size-8 items-end justify-center gap-[3px] rounded-[9px] bg-accent pb-2"
      >
        <span className="h-[7px] w-1 rounded-[1px] bg-accent-ink" />
        <span className="h-[11px] w-1 rounded-[1px] bg-accent-ink" />
        <span className="h-[15px] w-1 rounded-[1px] bg-accent-ink" />
      </span>
      KaizenLogs
    </Link>
  );
}
