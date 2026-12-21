import type { ReactNode } from "react";

const tones = {
  error: "border-red-500/40 bg-red-500/10",
  success: "border-green-500/40 bg-green-500/10",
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
      className={`rounded-lg border px-4 py-3 text-sm ${tones[tone]}`}
    >
      {children}
    </p>
  );
}
