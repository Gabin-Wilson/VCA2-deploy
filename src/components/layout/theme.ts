/** Local storage key of the theme the viewer picked ("light" or "dark"). */
export const THEME_STORAGE_KEY = "vca2:theme";

/**
 * Inline script run in <head> before the page paints: applies the stored theme,
 * or else the device's, as `data-theme` on <html>, so the page never flashes the
 * other theme. A subtree with its own `data-theme` (the projected leaderboard)
 * keeps it. Kept tiny and dependency-free on purpose.
 */
export const THEME_INIT_SCRIPT = `try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}`;
