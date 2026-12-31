"use client";

import { useState, useTransition } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DEFAULT_MODULES } from "@/features/entries/modules/registry";
import { finishWelcome } from "../actions";
import { SectionsEditor } from "./sections-editor";

// Only the browser knows its time zone, so the welcome screen sends it
// along with the sections you chose.
function browserTimeZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function UseDefaultTemplate() {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex flex-col gap-3">
      {error && <Alert tone="error">{error}</Alert>}
      <Button
        type="button"
        disabled={pending}
        className="w-full sm:w-auto sm:self-start"
        onClick={() =>
          startTransition(async () => {
            const result = await finishWelcome(browserTimeZone(), [
              ...DEFAULT_MODULES,
            ]);
            if (!result.ok) setError(result.error);
          })
        }
      >
        {pending ? "Setting up…" : "Use the default"}
      </Button>
    </div>
  );
}

export function CustomizeOnWelcome() {
  return (
    <SectionsEditor
      current={DEFAULT_MODULES}
      submitLabel="Start journaling"
      onSave={(sections) => finishWelcome(browserTimeZone(), sections)}
    />
  );
}
