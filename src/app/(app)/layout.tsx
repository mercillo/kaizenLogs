import { Suspense } from "react";
import { SaveTimeZone } from "@/features/settings/components/save-time-zone";
import { getMySettings } from "@/features/settings/queries";

// Wraps every signed-in page.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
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
