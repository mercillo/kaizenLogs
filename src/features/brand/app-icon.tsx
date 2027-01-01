import { ImageResponse } from "next/og";

// The app icon: three rising bars, "a little better every day". Drawn in
// code so every size stays sharp. Square and full-bleed: phones round the
// corners themselves, and the bars stay inside the middle 80% so Android
// can crop it to any shape (a "maskable" icon).
export function appIcon(size: number) {
  const bar = (height: number) => (
    <div
      style={{
        width: size * 0.12,
        height: size * height,
        background: "#ffffff",
        borderRadius: size * 0.02,
      }}
    />
  );
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        gap: size * 0.05,
        paddingBottom: size * 0.24,
        background: "#171717",
      }}
    >
      {bar(0.24)}
      {bar(0.38)}
      {bar(0.52)}
    </div>,
    { width: size, height: size },
  );
}
