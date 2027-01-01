import type { ReactNode } from "react";

// The top of a page, as on Today: a small label, a big title, an optional
// line under it, and anything else (like back/next links) on the right.
export function PageHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-2">
        {eyebrow && (
          <p className="text-xs font-semibold tracking-[0.12em] text-muted uppercase">
            {eyebrow}
          </p>
        )}
        <h1 className="text-4xl leading-none font-bold tracking-tight sm:text-5xl">
          {title}
        </h1>
        {description && <p className="mt-1 text-muted">{description}</p>}
      </div>
      {children}
    </header>
  );
}

// Back/next links beside a page title: "← Previous day", "December →".
export const pillLinkStyles =
  "inline-flex min-h-11 items-center rounded-xl border border-line px-4 text-sm font-medium transition-colors hover:bg-card";
