import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { todayIn } from "@/features/entries/dates";
import { getMySettings } from "@/features/settings/queries";

export const metadata: Metadata = { title: "Today" };

// Sends you to today's page, using the date in your own time zone.
export default function TodayPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
      <Suspense fallback={<p className="text-foreground/70">Opening today…</p>}>
        <GoToToday />
      </Suspense>
    </main>
  );
}

async function GoToToday() {
  const settings = await getMySettings();
  // On a first visit, the layout saves the time zone and refreshes this page.
  if (!settings) {
    return <p className="text-foreground/70">Setting up your journal…</p>;
  }
  redirect(`/day/${todayIn(settings.timeZone)}`);
}
