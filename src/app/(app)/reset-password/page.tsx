import type { Metadata } from "next";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { Logo } from "@/features/navigation/logo";

export const metadata: Metadata = { title: "Set a new password" };

// Reached from the reset email, which signs the person in first.
// The proxy keeps signed-out visitors away; the action checks again.
export default function ResetPasswordPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 px-6 py-12">
      <header className="flex flex-col items-center gap-3 text-center">
        <Logo href="/today" />
        <h1 className="mt-4 text-3xl font-bold tracking-tight">
          Set a new password
        </h1>
        <p className="text-muted">
          You&apos;ll stay signed in here. Other devices will be signed out.
        </p>
      </header>

      <ResetPasswordForm />
    </main>
  );
}
