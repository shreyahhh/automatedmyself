export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "command-center-theme";

/** Pure so it's unit-testable; the inline anti-FOUC script in layout.tsx re-implements this same precedence in plain JS. */
export function resolveInitialTheme(stored: string | null, prefersDark: boolean): Theme {
  if (stored === "light" || stored === "dark") return stored;
  return prefersDark ? "dark" : "light";
}

/** Source of truth for the inline <head> script — keeps the real logic in one tested place, stringified at render time. */
export function themeInitScript(): string {
  return `(function(){try{var s=localStorage.getItem('${THEME_STORAGE_KEY}');var d=window.matchMedia('(prefers-color-scheme: dark)').matches;var t=(s==='light'||s==='dark')?s:(d?'dark':'light');if(t==='dark')document.documentElement.classList.add('dark');}catch(e){}})();`;
}
