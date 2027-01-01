import type { Metadata } from "next";
import Link from "next/link";
import { signInWithGoogle } from "@/features/auth/actions";
import { GoogleButton } from "@/features/auth/components/google-button";
import { OrDivider } from "@/features/auth/components/or-divider";
import { SignUpForm } from "@/features/auth/components/sign-up-form";
import { Logo } from "@/features/navigation/logo";

export const metadata: Metadata = { title: "Create account" };

export default function SignUpPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 px-6 py-12">
      <header className="flex flex-col items-center gap-3 text-center">
        <Logo href="/" />
        <h1 className="mt-4 text-3xl font-bold tracking-tight">
          Create your account
        </h1>
        <p className="text-muted">Start your daily journal.</p>
      </header>

      <div className="flex flex-col gap-6">
        {/* Google has no separate sign-up: the first sign-in creates the
            account, and the welcome screen sets it up. */}
        <form action={signInWithGoogle}>
          <GoogleButton label="Sign up with Google" />
        </form>
        <OrDivider />
        <SignUpForm />
      </div>

      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-foreground underline underline-offset-4"
        >
          Sign in
        </Link>
      </p>
      <p className="text-center text-sm text-muted">
        <Link href="/privacy" className="underline underline-offset-4">
          Privacy
        </Link>
      </p>
    </main>
  );
}
