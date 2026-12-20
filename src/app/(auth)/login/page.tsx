import type { Metadata } from "next";
import { Suspense } from "react";
import { signInWithGoogle } from "@/features/auth/actions";
import { GoogleButton } from "@/features/auth/components/google-button";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 px-6 py-12">
      <header className="flex flex-col gap-2 text-center">
        <h1 className="text-3xl font-semibold tracking-tight">KaizenLogs</h1>
        <p className="text-foreground/70">A few quiet minutes, every day.</p>
      </header>

      {/* The URL is only known at request time, so this part streams in. */}
      <Suspense fallback={<div className="h-12" />}>
        <SignInForm searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function SignInForm({
  searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
  const { next, error } = await searchParams;

  return (
    <form action={signInWithGoogle} className="flex flex-col gap-4">
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm"
        >
          Sign-in didn&apos;t finish. Please try again.
        </p>
      )}
      {/* Checked by safeNextPath on the server before it's used. */}
      {typeof next === "string" && (
        <input type="hidden" name="next" value={next} />
      )}
      <GoogleButton />
    </form>
  );
}
