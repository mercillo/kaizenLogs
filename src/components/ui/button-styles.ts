// Shared button styles. Use on <button> and on links that should look like buttons.
const base =
  "inline-flex h-12 cursor-pointer items-center justify-center gap-3 rounded-lg px-5 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const variants = {
  primary: "bg-foreground text-background hover:bg-foreground/85",
  secondary: "border border-foreground/20 hover:bg-foreground/5",
};

export type ButtonVariant = keyof typeof variants;

export function buttonStyles(
  variant: ButtonVariant = "primary",
  className = "",
) {
  return `${base} ${variants[variant]} ${className}`.trim();
}
