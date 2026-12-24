"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { saveBlock } from "@/features/entries/actions";
import { ModuleEditor } from "@/features/entries/components/module-editor";
import { type ModuleType, modules } from "@/features/entries/modules/registry";

type Status =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved" }
  | { kind: "error"; message: string };

type Props = { date: string; type: ModuleType; initial: unknown };

// The frame around every section, whatever its kind: the heading, saving,
// and the status line. The editor inside comes from the definition's kind.
export function SectionEditor({ date, type, initial }: Props) {
  const definition = modules[type];
  const [current, setCurrent] = useState<unknown>(() =>
    definition.read(initial),
  );
  const [lastSaved, setLastSaved] = useState(() =>
    JSON.stringify(definition.read(initial)),
  );
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [, startTransition] = useTransition();

  // What would be saved: cleaned up by the definition's own rules. If it doesn't
  // pass them, send it anyway and show the server's message.
  const parsed = definition.schema.safeParse(current);
  const toSave = parsed.success ? parsed.data : current;
  const changed = JSON.stringify(toSave) !== lastSaved;
  const labelId = `section-${type}`;

  function save() {
    setStatus({ kind: "saving" });
    startTransition(async () => {
      const result = await saveBlock(date, type, toSave);
      if (result.ok) {
        setLastSaved(JSON.stringify(toSave));
        setStatus({ kind: "saved" });
      } else {
        setStatus({ kind: "error", message: result.error });
      }
    });
  }

  return (
    <section
      aria-labelledby={labelId}
      className="flex flex-col gap-3 rounded-xl border border-foreground/15 p-4 sm:p-5"
    >
      <h2 id={labelId} className="text-lg font-semibold">
        {definition.label}
      </h2>

      <ModuleEditor
        type={type}
        labelId={labelId}
        initial={initial}
        onChange={(data) => {
          setCurrent(data);
          if (status.kind !== "saving") setStatus({ kind: "idle" });
        }}
      />

      <div className="flex items-center justify-between gap-3">
        <p aria-live="polite" className="text-sm text-foreground/70">
          {status.kind === "saving" && "Saving…"}
          {status.kind === "saved" && !changed && "Saved ✓"}
          {status.kind === "error" && (
            <span className="text-red-500">{status.message}</span>
          )}
        </p>
        <Button
          variant="secondary"
          onClick={save}
          disabled={!changed || status.kind === "saving"}
          className="h-10 px-4 text-sm"
        >
          Save
        </Button>
      </div>
    </section>
  );
}
