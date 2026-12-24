"use client";

import type { ReactNode } from "react";
import { useCollapsed } from "./use-collapsed";

type Props = {
  storageKey: string;
  collapsedByDefault?: boolean;
  className?: string;
  children: ReactNode; // a <summary> first, then the content
};

// A <details> that remembers whether you closed it, on this device.
export function RememberedDetails({
  storageKey,
  collapsedByDefault = false,
  className,
  children,
}: Props) {
  const [collapsed, setCollapsed] = useCollapsed(
    storageKey,
    collapsedByDefault,
  );
  return (
    <details
      open={!collapsed}
      onToggle={(e) => {
        if (e.currentTarget.open === collapsed) {
          setCollapsed(!e.currentTarget.open);
        }
      }}
      className={className}
    >
      {children}
    </details>
  );
}
