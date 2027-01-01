import type { ReactNode } from "react";

const tones = {
  error: "border-danger/40 bg-danger/10",
  success: "border-success/40 bg-success/10",
};

export function Alert({
  tone,
  children,
}: {
  tone: keyof typeof tones;
  children: ReactNode;
}) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-xl border px-4 py-3 text-sm ${tones[tone]}`}
    >
      {children}
    </p>
  );
}
