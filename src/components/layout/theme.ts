/** Local storage key of the theme the viewer picked ("light" or "dark"). */
export const THEME_STORAGE_KEY = "vca2:theme";

/** What the viewer chose: a fixed theme, or "system" to follow the device. */
export type ThemePreference = "light" | "dark" | "system";

/** Event fired on `window` after the preference changed in this page, so menus can resync. */
export const THEME_CHANGE_EVENT = "vca2:theme-change";

/**
 * Inline script run in <head> before the page paints: applies the stored theme,
 * or else the device's, as `data-theme` on <html>, so the page never flashes the
 * other theme. A subtree with its own `data-theme` (the projected leaderboard)
 * keeps it. Kept tiny and dependency-free on purpose.
 */
export const THEME_INIT_SCRIPT = `try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}`;

/** Reads a stored value as a preference: anything but "light" or "dark" means "system". */
export function parseThemePreference(raw: string | null): ThemePreference {
  return raw === "light" || raw === "dark" ? raw : "system";
}

/** The preference stored in this browser ("system" when none, or when storage is unavailable). */
export function readThemePreference(): ThemePreference {
  try {
    return parseThemePreference(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "system";
  }
}

/**
 * Applies a preference right away, without reload, and remembers it. "system"
 * removes the stored key and follows the device's colour scheme, as the
 * initialisation script does on load.
 */
export function applyThemePreference(preference: ThemePreference): void {
  const resolved =
    preference === "system"
      ? matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : preference;
  document.documentElement.dataset.theme = resolved;
  try {
    if (preference === "system") localStorage.removeItem(THEME_STORAGE_KEY);
    else localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Storage refused (private mode): the theme still changes for this page.
  }
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}
