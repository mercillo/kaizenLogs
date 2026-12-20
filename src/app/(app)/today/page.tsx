import type { Metadata } from "next";
import { Suspense } from "react";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { requireUser } from "@/features/auth/user";

export const metadata: Metadata = { title: "Today" };

// Placeholder: somewhere to land after sign-in until the journal is built.
export default function TodayPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-8 sm:py-12">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
        Today
      </h1>
      <Suspense fallback={<p className="text-foreground/70">Loading…</p>}>
        <Account />
      </Suspense>
    </main>
  );
}

async function Account() {
  const user = await requireUser();

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="break-words text-foreground/70">
        Signed in as {user.email ?? "unknown"}
      </p>
      <SignOutButton />
    </div>
  );
}
