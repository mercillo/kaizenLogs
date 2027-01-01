// Light or Dark. Until someone picks one, the device's setting decides.
// Saved per device in localStorage, so it needs no account and no server
// round trip.
export type Theme = "light" | "dark";
export const THEME_KEY = "theme";

// Runs in <head> before the first paint: applies a saved Light or Dark so
// the page never flashes the other one. With nothing saved it does
// nothing: the CSS follows prefers-color-scheme when data-theme is absent.
export const themeScript = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

const DARK_QUERY = "(prefers-color-scheme: dark)";

// The theme on screen: the saved choice, else the device's setting.
export function readTheme(): Theme {
  try {
    const t = localStorage.getItem(THEME_KEY);
    if (t === "light" || t === "dark") return t;
  } catch {
    // No storage: fall through to the device's setting.
  }
  return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

const listeners = new Set<() => void>();

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Private mode etc.: still switch for this visit.
  }
  document.documentElement.setAttribute("data-theme", theme);
  listeners.forEach((listener) => listener());
}

// Calls back when the theme is picked here, or when the device's setting
// changes (which matters only until someone picks).
export function subscribeTheme(listener: () => void) {
  listeners.add(listener);
  const media = window.matchMedia(DARK_QUERY);
  media.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", listener);
  };
}
