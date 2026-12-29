export const THEMES = ["light", "dark", "device"] as const;
export type Theme = (typeof THEMES)[number];

const STORAGE_KEY = "samadhan_theme";
const CHANGE_EVENT = "samadhan-theme";
/** The top of the page, for the browser's own bar on a phone. Matches `--frame` in globals.css. */
const BAR = { light: "#e9ebee", dark: "#0b1019" };

/**
 * Runs in <head> before the first paint, so a dark page never flashes white.
 * It also follows the device, this tab and other tabs. Nothing else sets the class.
 * Storage can be blocked: then the theme is the device's.
 */
export const THEME_SCRIPT = `(() => {
  const device = matchMedia("(prefers-color-scheme: dark)");
  const apply = () => {
    let saved = null;
    try { saved = localStorage.getItem("${STORAGE_KEY}"); } catch {}
    const dark = saved === "dark" || (saved !== "light" && device.matches);
    document.documentElement.classList.toggle("dark", dark);
    let bar = document.querySelector('meta[name="theme-color"]');
    if (!bar) {
      bar = document.createElement("meta");
      bar.name = "theme-color";
      document.head.append(bar);
    }
    bar.content = dark ? "${BAR.dark}" : "${BAR.light}";
  };
  apply();
  device.addEventListener("change", apply);
  addEventListener("storage", apply);
  addEventListener("${CHANGE_EVENT}", apply);
})()`;

export function isTheme(value: unknown): value is Theme {
  return THEMES.some((theme) => theme === value);
}

export function savedTheme(): Theme {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return isTheme(saved) ? saved : "device";
  } catch {
    return "device";
  }
}

export function saveTheme(theme: Theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Storage is blocked. The page keeps the device's theme.
  }
  dispatchEvent(new Event(CHANGE_EVENT));
}

export function onThemeChange(listener: () => void) {
  addEventListener("storage", listener);
  addEventListener(CHANGE_EVENT, listener);
  return () => {
    removeEventListener("storage", listener);
    removeEventListener(CHANGE_EVENT, listener);
  };
}
