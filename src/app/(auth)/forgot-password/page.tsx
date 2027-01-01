import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
import { Logo } from "@/features/navigation/logo";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 px-6 py-12">
      <header className="flex flex-col items-center gap-3 text-center">
        <Logo href="/" />
        <h1 className="mt-4 text-3xl font-bold tracking-tight">
          Forgot your password?
        </h1>
        <p className="text-muted">
          We&apos;ll email you a link to set a new one. Signed up with Google?
          This adds a password to the same account.
        </p>
      </header>

      <ForgotPasswordForm />

      <p className="text-center text-sm text-muted">
        <Link
          href="/login"
          className="font-medium text-foreground underline underline-offset-4"
        >
          Back to sign in
        </Link>
      </p>
    </main>
  );
}
