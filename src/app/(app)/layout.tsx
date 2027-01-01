import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  TabBar,
  TabBarView,
  TopBar,
  TopBarView,
} from "@/features/navigation/app-nav";
import { getMySettings } from "@/features/settings/queries";

// Wraps every signed-in page: a top bar on wide screens, a tab bar on
// phones (PLAN decision 23).
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {/* For keyboard users: jump past the menu. Visible only when focused. */}
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-30 focus:rounded-lg focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-medium"
      >
        Skip to content
      </a>
      {/* The current path streams in; until then, the bar without a highlight. */}
      <Suspense fallback={<TopBarView pathname={null} />}>
        <TopBar />
      </Suspense>
      {/* Room at the bottom on phones so the tab bar never covers content. */}
      <div
        id="content"
        tabIndex={-1}
        className="flex flex-1 flex-col pb-[calc(5rem+env(safe-area-inset-bottom))] outline-none md:pb-0"
      >
        {children}
      </div>
      <Suspense fallback={<TabBarView pathname={null} />}>
        <TabBar />
      </Suspense>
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
