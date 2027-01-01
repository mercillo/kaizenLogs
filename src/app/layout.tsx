import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { themeScript } from "@/features/theme/theme";
import "./globals.css";

// Self-hosted by next/font: no request to Google when a page loads.
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: { default: "KaizenLogs", template: "%s · KaizenLogs" },
  description: "A small daily journal. A little better every day.",
  // Opened from the iPhone home screen: full screen, with this name.
  appleWebApp: {
    capable: true,
    title: "KaizenLogs",
    statusBarStyle: "default",
  },
};

// The browser bar's colour, matching the page in light and dark mode.
// viewportFit: "cover" lets the tab bar sit above the home indicator.
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#101114" },
  ],
};

// suppressHydrationWarning: the theme script may set data-theme on <html>
// before React loads, which is meant to differ from the server's HTML.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
