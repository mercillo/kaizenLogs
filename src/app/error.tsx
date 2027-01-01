"use client";

import { ErrorView } from "@/components/error-view";

// Errors on any page; the signed-in pages have their own, inside the header.
export default function Error(props: { error: unknown; retry: () => void }) {
  return <ErrorView {...props} />;
}
