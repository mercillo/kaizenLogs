import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { saveSections } from "@/features/settings/actions";
import { SectionsEditor } from "@/features/settings/components/sections-editor";
import { getMySettings } from "@/features/settings/queries";

export const metadata: Metadata = { title: "Customize your day" };

export default function SectionsPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-4xl leading-none font-bold tracking-tight sm:text-5xl">
          Customize your day
        </h1>
        <p className="text-muted">
          Which sections your journal shows each day, and in what order.
        </p>
      </header>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Sections />
      </Suspense>
      <Link
        href="/settings"
        className="self-start text-sm font-semibold text-accent underline-offset-4 hover:underline"
      >
        ← Settings
      </Link>
    </main>
  );
}

async function Sections() {
  const settings = await getMySettings();
  if (!settings) return null; // The layout sends you to /welcome.
  return (
    <Card aria-label="Your sections">
      <SectionsEditor
        current={settings.modules}
        onSave={saveSections}
        submitLabel="Save"
      />
    </Card>
  );
}
