"use client";

// The last resort: an error in the root layout itself. Renders its own
// document, without the app's styles, so it's styled inline.
export default function GlobalError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          maxWidth: 480,
          margin: "0 auto",
          padding: "64px 24px",
          lineHeight: 1.5,
        }}
      >
        <title>Something went wrong · KaizenLogs</title>
        <h1 style={{ fontSize: 28, margin: "0 0 12px" }}>
          Something went wrong
        </h1>
        <p style={{ margin: "0 0 24px" }}>
          KaizenLogs couldn&apos;t load. Anything that showed
          &ldquo;Saved&rdquo; is safe.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          style={{
            height: 48,
            padding: "0 20px",
            borderRadius: 8,
            border: 0,
            background: "#171717",
            color: "#fff",
            fontSize: 16,
            cursor: "pointer",
          }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
