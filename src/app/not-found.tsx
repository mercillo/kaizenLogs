import type { Metadata } from "next";
import Link from "next/link";
import { buttonStyles } from "@/components/ui/button-styles";

export const metadata: Metadata = { title: "Page not found" };

// Any URL that doesn't exist, and any notFound() call (e.g. a bad date).
export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 px-6 py-16">
      <p className="text-sm font-medium text-foreground/60">404</p>
      <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="text-foreground/70">
        That page doesn&apos;t exist, or the link is wrong.
      </p>
      <Link href="/" className={buttonStyles("primary", "self-start")}>
        Go to KaizenLogs
      </Link>
    </main>
  );
}
