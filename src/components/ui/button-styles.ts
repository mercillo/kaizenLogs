// Shared button styles. Use on <button> and on links that should look like buttons.
const base =
  "inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl px-5 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60";

const variants = {
  primary: "bg-accent text-accent-ink hover:brightness-110",
  secondary: "border border-line bg-background hover:bg-card",
};

export type ButtonVariant = keyof typeof variants;

export function buttonStyles(
  variant: ButtonVariant = "primary",
  className = "",
) {
  return `${base} ${variants[variant]} ${className}`.trim();
}
