import type { ComponentProps } from "react";

// A panel that groups related content. Renders a <section> by default;
// give it aria-labelledby pointing at its heading.
export function Card({ className = "", ...props }: ComponentProps<"section">) {
  return (
    <section
      className={`flex flex-col gap-4 rounded-2xl border border-foreground/10 bg-foreground/[0.02] p-4 shadow-sm sm:p-5 ${className}`.trim()}
      {...props}
    />
  );
}

// The top row of a card: a title on the left, anything else on the right.
export function CardHeader({
  className = "",
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      className={`flex min-h-8 items-center justify-between gap-3 ${className}`.trim()}
      {...props}
    />
  );
}
