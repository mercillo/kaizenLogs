"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createSettings } from "@/features/settings/actions";

// Rendered only when the user has no settings yet. Only the browser knows
// its time zone, so it sends it once, then refreshes the page to use it.
export function SaveTimeZone() {
  const router = useRouter();

  useEffect(() => {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    createSettings(timeZone).then(() => router.refresh());
  }, [router]);

  return null;
}
