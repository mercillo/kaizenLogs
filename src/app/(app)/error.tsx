"use client";

import { ErrorView } from "@/components/error-view";

// Errors on signed-in pages, shown under the header so the menu still works.
export default function Error(props: { error: unknown; retry: () => void }) {
  return <ErrorView {...props} />;
}
