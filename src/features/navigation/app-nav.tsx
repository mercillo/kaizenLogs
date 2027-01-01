"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeSwitch } from "@/features/theme/theme-switch";
import { Icon, type IconName } from "./icons";
import { Logo } from "./logo";

const ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: "/today", label: "Today", icon: "today" },
  { href: "/goals", label: "Goals", icon: "goals" },
  { href: "/history", label: "History", icon: "history" },
  { href: "/friends", label: "Friends", icon: "friends" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

// Which tab a path belongs to: any single day counts as Today. Null while
// the path is still loading (the Suspense fallback): nothing is marked.
function isActive(pathname: string | null, href: string) {
  if (pathname === null) return false;
  if (href === "/today")
    return pathname === "/today" || pathname.startsWith("/day/");
  return pathname === href || pathname.startsWith(`${href}/`);
}

// Wide screens: a pinned bar with the logo, the menu and the theme switch.
export function TopBar() {
  return <TopBarView pathname={usePathname()} />;
}

export function TopBarView({ pathname }: { pathname: string | null }) {
  return (
    <header className="sticky top-0 z-20 hidden border-b border-line bg-background/90 backdrop-blur md:block">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-2 lg:px-12">
        <Logo />
        <nav aria-label="Main" className="flex gap-1">
          {ITEMS.map(({ href, label, icon }) => {
            const on = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={on ? "page" : undefined}
                className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-sm transition-colors ${on ? "bg-accent-soft font-semibold text-accent" : "font-medium text-foreground hover:bg-card"}`}
              >
                <Icon name={icon} size={18} />
                {label}
              </Link>
            );
          })}
        </nav>
        <ThemeSwitch compact />
      </div>
    </header>
  );
}

// Phones: the same menu as a tab bar along the bottom, clear of the
// home indicator.
export function TabBar() {
  return <TabBarView pathname={usePathname()} />;
}

export function TabBarView({ pathname }: { pathname: string | null }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto flex max-w-lg">
        {ITEMS.map(({ href, label, icon }) => {
          const on = isActive(pathname, href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] ${on ? "font-semibold text-accent" : "font-medium text-muted"}`}
              >
                <Icon name={icon} size={22} strokeWidth={on ? 2 : 1.7} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
