"use client";

import { useId } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { saveBlock } from "@/features/entries/actions";
import { SaveStatus } from "@/features/entries/autosave/save-status";
import { useAutosave } from "@/features/entries/autosave/use-autosave";
import { ModuleEditor } from "@/features/entries/components/module-editor";
import { type ModuleType, modules } from "@/features/entries/modules/registry";

type Props = { date: string; type: ModuleType; initial: unknown };

// The card around every section, whatever its kind: the heading, autosave,
// and the save status. The editor inside comes from the definition's kind.
export function SectionEditor({ date, type, initial }: Props) {
  const definition = modules[type];
  // Unique per card: Next keeps recently visited days in the page (hidden),
  // so an id like "section-grateful" could otherwise exist twice.
  const labelId = `section-${type}-${useId()}`;
  const { status, change, flush, retry } = useAutosave<unknown>(
    definition.read(initial),
    (data) => saveBlock(date, type, data),
  );

  return (
    <Card aria-labelledby={labelId}>
      <CardHeader>
        <h2 id={labelId} className="text-lg font-semibold">
          {definition.label}
        </h2>
        <SaveStatus status={status} onRetry={retry} />
      </CardHeader>

      {/* Leaving any field in the card saves it right away. */}
      <div onBlur={() => void flush()}>
        <ModuleEditor
          type={type}
          date={date}
          labelId={labelId}
          initial={initial}
          onChange={(data, options) => {
            // Clean the data by the definition's rules first (trimmed, empty
            // rows at the end dropped). If it doesn't pass them, send it
            // anyway and show the server's message.
            const parsed = definition.schema.safeParse(data);
            change(parsed.success ? parsed.data : data, options);
          }}
        />
      </div>

      {status.kind === "error" && (
        <p role="alert" className="text-sm text-red-500">
          {status.message}
        </p>
      )}
    </Card>
  );
}
