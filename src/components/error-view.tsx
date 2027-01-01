"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

// What error.tsx files show. Logs only the error's id (digest), never its
// message, which could include what someone wrote.
export function ErrorView({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const digest =
    error instanceof Error && "digest" in error
      ? String((error as Error & { digest?: string }).digest ?? "")
      : "";
  useEffect(() => {
    console.error(`Page error${digest ? ` ${digest}` : ""}`);
  }, [digest]);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">
        Something went wrong
      </h1>
      <p className="text-foreground/70">
        This page couldn&apos;t load. Anything that showed &ldquo;Saved&rdquo;
        is safe. Try again, or come back in a minute.
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <Button onClick={() => retry()}>Try again</Button>
        <Link
          href="/"
          className="text-sm font-medium underline underline-offset-4"
        >
          Go to KaizenLogs
        </Link>
      </div>
      {digest && (
        <p className="text-xs text-foreground/60">Error id: {digest}</p>
      )}
    </main>
  );
}
