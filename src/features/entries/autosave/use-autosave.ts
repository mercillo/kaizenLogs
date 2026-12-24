"use client";

import { useEffect, useState } from "react";
import {
  type AutosaveStatus,
  type SaveResult,
  createAutosaver,
} from "./autosaver";

const DELAY_MS = 800;

// Autosave for one piece of data in a component. Also saves when the tab is
// hidden (switching apps on a phone) or the component goes away (moving to
// another day), and warns before closing the tab with unsaved changes.
export function useAutosave<T>(
  initial: T,
  save: (data: T) => Promise<SaveResult>,
) {
  const [status, setStatus] = useState<AutosaveStatus>({ kind: "idle" });
  const [saver] = useState(() =>
    createAutosaver({ initial, save, delayMs: DELAY_MS, onStatus: setStatus }),
  );

  useEffect(() => {
    const saveNow = () => void saver.flush();
    const onVisibility = () => {
      if (document.visibilityState === "hidden") saveNow();
    };
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!saver.hasUnsaved()) return;
      saveNow();
      // Asks the browser to show its "Leave site?" warning.
      event.preventDefault();
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", saveNow);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", saveNow);
      window.removeEventListener("beforeunload", onBeforeUnload);
      saveNow();
      saver.dispose();
    };
  }, [saver]);

  return {
    status,
    change: saver.change,
    flush: saver.flush,
    retry: saver.retry,
  };
}
