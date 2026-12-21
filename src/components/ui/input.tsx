import type { ComponentProps } from "react";

type InputProps = ComponentProps<"input"> & {
  name: string;
  label: string;
  hint?: string;
  error?: string;
};

// A labelled text field. The hint and error are linked to the input so
// screen readers announce them.
export function Input({
  name,
  label,
  hint,
  error,
  id = name,
  className = "",
  ...props
}: InputProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={
          [hintId, errorId].filter(Boolean).join(" ") || undefined
        }
        className={`h-12 rounded-lg border border-foreground/20 bg-transparent px-4 text-base outline-offset-2 focus-visible:outline-2 aria-invalid:border-red-500 ${className}`.trim()}
        {...props}
      />
      {hint && !error && (
        <p id={hintId} className="text-sm text-foreground/60">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-sm text-red-500">
          {error}
        </p>
      )}
    </div>
  );
}
