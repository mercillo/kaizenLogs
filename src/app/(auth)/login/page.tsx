import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { signInWithGoogle } from "@/features/auth/actions";
import { EmailSignInForm } from "@/features/auth/components/email-sign-in-form";
import { GoogleButton } from "@/features/auth/components/google-button";

export const metadata: Metadata = { title: "Sign in" };

const errorMessages: Record<string, string> = {
  confirm:
    "That link is invalid or has expired. Try signing in, or sign up again.",
};
const DEFAULT_ERROR = "Sign-in didn't finish. Please try again.";

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 px-6 py-12">
      <header className="flex flex-col gap-2 text-center">
        <h1 className="text-3xl font-semibold tracking-tight">KaizenLogs</h1>
        <p className="text-foreground/70">A few quiet minutes, every day.</p>
      </header>

      {/* The URL is only known at request time, so this part streams in. */}
      <Suspense fallback={<div className="h-80" />}>
        <SignInOptions searchParams={searchParams} />
      </Suspense>

      <p className="text-center text-sm text-foreground/70">
        New here?{" "}
        <Link
          href="/signup"
          className="font-medium text-foreground underline underline-offset-4"
        >
          Create an account
        </Link>
      </p>
      <p className="text-center text-sm text-foreground/60">
        <Link href="/privacy" className="underline underline-offset-4">
          Privacy
        </Link>
      </p>
    </main>
  );
}

async function SignInOptions({
  searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
  const { next, error, deleted } = await searchParams;
  // Checked by safeNextPath on the server before it's used.
  const nextPath = typeof next === "string" ? next : undefined;
  const errorMessage =
    typeof error === "string"
      ? (errorMessages[error] ?? DEFAULT_ERROR)
      : undefined;

  return (
    <div className="flex flex-col gap-6">
      {errorMessage && <Alert tone="error">{errorMessage}</Alert>}
      {deleted === "1" && (
        <Alert tone="success">
          Your account and everything in it have been deleted.
        </Alert>
      )}

      <form action={signInWithGoogle}>
        {nextPath && <input type="hidden" name="next" value={nextPath} />}
        <GoogleButton />
      </form>

      <div
        className="flex items-center gap-3 text-sm text-foreground/60"
        aria-hidden="true"
      >
        <span className="h-px flex-1 bg-foreground/15" />
        or
        <span className="h-px flex-1 bg-foreground/15" />
      </div>

      <EmailSignInForm next={nextPath} />
    </div>
  );
}
