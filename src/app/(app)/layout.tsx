import Link from "next/link";
import { Suspense } from "react";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { SaveTimeZone } from "@/features/settings/components/save-time-zone";
import { getMySettings } from "@/features/settings/queries";

// Wraps every signed-in page.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="border-b border-foreground/10">
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/today" className="font-semibold tracking-tight">
            KaizenLogs
          </Link>
          <nav aria-label="Main" className="flex items-center gap-4">
            <Link
              href="/goals"
              className="text-sm font-medium underline-offset-4 hover:underline"
            >
              Goals
            </Link>
            <Link
              href="/history"
              className="text-sm font-medium underline-offset-4 hover:underline"
            >
              History
            </Link>
            <SignOutButton className="h-10 px-4 text-sm" />
          </nav>
        </div>
      </header>
      {children}
      {/* Reads the session, so it streams in without holding up the page. */}
      <Suspense fallback={null}>
        <FirstSignInSetup />
      </Suspense>
    </>
  );
}

async function FirstSignInSetup() {
  const settings = await getMySettings();
  return settings ? null : <SaveTimeZone />;
}
