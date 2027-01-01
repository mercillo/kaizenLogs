"use client";

import { type ComponentProps, useLayoutEffect, useRef } from "react";

type Props = Omit<ComponentProps<"textarea">, "value"> & {
  value: string;
  // For list items: one line of text that wraps. Enter doesn't add a line
  // break, and pasted line breaks become spaces.
  singleLine?: boolean;
};

// A text box that grows to fit what's written, so long text on a phone is
// always fully visible instead of scrolling sideways or hiding.
// (CSS `field-sizing: content` does this, but Safari doesn't support it yet.)
export function GrowingTextarea({
  value,
  singleLine = false,
  rows = 1,
  onChange,
  onKeyDown,
  className = "",
  ...props
}: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);

  // Fit the height to the text: whenever it changes, and whenever the box
  // gets wider or narrower (rotating a phone, resizing a window).
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.height = "auto";
      // scrollHeight leaves out the border, so add it back.
      const border = el.offsetHeight - el.clientHeight;
      el.style.height = `${el.scrollHeight + border}px`;
    };
    fit();
    // Only react to width changes; our own height change shouldn't loop.
    let width = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      fit();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={rows}
      value={value}
      onKeyDown={(event) => {
        if (singleLine && event.key === "Enter") event.preventDefault();
        onKeyDown?.(event);
      }}
      onChange={(event) => {
        if (singleLine && /[\r\n]/.test(event.target.value)) {
          event.target.value = event.target.value.replace(/[\r\n]+/g, " ");
        }
        onChange?.(event);
      }}
      className={`resize-none overflow-hidden ${className}`}
      {...props}
    />
  );
}
