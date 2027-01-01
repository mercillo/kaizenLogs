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
        className={`h-12 rounded-xl border border-line bg-field px-4 text-base aria-invalid:border-danger read-only:bg-card read-only:text-muted ${className}`.trim()}
        {...props}
      />
      {hint && !error && (
        <p id={hintId} className="text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
