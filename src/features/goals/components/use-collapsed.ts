"use client";

import { useSyncExternalStore } from "react";

// Whether something is collapsed, remembered on this device. The server
// (and the browser's first render) use the default, then the saved choice
// applies; useSyncExternalStore makes that switch without a
// mismatch between server and browser.
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener); // other tabs
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useCollapsed(key: string, collapsedByDefault = false) {
  const collapsed = useSyncExternalStore(
    subscribe,
    () => {
      const saved = localStorage.getItem(key);
      return saved === null ? collapsedByDefault : saved === "1";
    },
    () => collapsedByDefault,
  );
  function setCollapsed(value: boolean) {
    localStorage.setItem(key, value ? "1" : "0");
    listeners.forEach((listener) => listener());
  }
  return [collapsed, setCollapsed] as const;
}
