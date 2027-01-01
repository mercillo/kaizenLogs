import type { MetadataRoute } from "next";

// Lets "Add to Home Screen" install the app: its own icon, and it opens
// without the browser bar. Signed-out visitors starting at /today are sent
// to sign in first.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KaizenLogs",
    short_name: "KaizenLogs",
    description: "A small daily journal. A little better every day.",
    start_url: "/today",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [192, 512].flatMap((size) =>
      (["any", "maskable"] as const).map((purpose) => ({
        src: `/icon/${size}`,
        sizes: `${size}x${size}`,
        type: "image/png",
        purpose,
      })),
    ),
  };
}
