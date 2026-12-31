import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getMySettings } from "@/features/settings/queries";

// Wraps every signed-in page.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="border-b border-foreground/10">
        <div className="mx-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
          <Link href="/today" className="font-semibold tracking-tight">
            KaizenLogs
          </Link>
          <nav aria-label="Main" className="flex items-center gap-3 sm:gap-4">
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
            <Link
              href="/friends"
              className="text-sm font-medium underline-offset-4 hover:underline"
            >
              Friends
            </Link>
            <Link
              href="/settings"
              className="text-sm font-medium underline-offset-4 hover:underline"
            >
              Settings
            </Link>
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

// No settings yet means a brand-new account: set it up first.
async function FirstSignInSetup() {
  const settings = await getMySettings();
  if (!settings) redirect("/welcome");
  return null;
}
