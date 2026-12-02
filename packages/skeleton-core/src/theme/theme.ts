// The shared theme choice for every app on the kit. Three themes, one saved value, no app names.
// Pure helpers plus a guarded browser store. Colors live in each app's own token file.

/** The three themes, in cycle order. Dark is first and is the default. */
export const THEME_IDS = ["dark", "light", "high-contrast"] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export const DEFAULT_THEME: ThemeId = "dark";

/** The one key the saved theme uses. The page script in each index.html reads the same key. */
export const THEME_STORAGE_KEY = "sentinel-theme";

/** Plain names for each theme, for labels and tooltips. */
export const THEME_NAMES: Readonly<Record<ThemeId, string>> = {
  dark: "Dark Industrial",
  light: "Crisp Daylight",
  "high-contrast": "Job-Site High Contrast",
};

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && (THEME_IDS as readonly string[]).includes(value);
}

/** The saved value as a theme. Anything that is not one of the three themes gives the default. */
export function parseTheme(value: unknown): ThemeId {
  return isThemeId(value) ? value : DEFAULT_THEME;
}

/** The theme one click after this one. Wraps from the last back to the first. */
export function nextTheme(current: ThemeId): ThemeId {
  const i = THEME_IDS.indexOf(current);
  return THEME_IDS[(i + 1) % THEME_IDS.length] as ThemeId;
}

/** Words for the cycler button: what is on now, and what a click gives. */
export function cyclerLabel(current: ThemeId): { label: string; title: string } {
  const now = THEME_NAMES[current];
  const next = THEME_NAMES[nextTheme(current)];
  return {
    label: `Theme: ${now}. Switch to ${next}.`,
    title: `${now} theme. Click for ${next}.`,
  };
}

/** The part of a browser store the theme needs. */
export interface ThemeStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** The browser's store, or undefined where there is none or it throws (private mode, blocked). */
export function browserThemeStore(): ThemeStore | undefined {
  try {
    const found = (globalThis as { localStorage?: ThemeStore }).localStorage;
    if (found === undefined) return undefined;
    // Touch it once: some browsers throw only on access.
    found.getItem(THEME_STORAGE_KEY);
    return found;
  } catch {
    return undefined;
  }
}

/** The saved theme. Missing, unreadable, or unknown values give the default. */
export function readSavedTheme(store: ThemeStore | undefined = browserThemeStore()): ThemeId {
  if (store === undefined) return DEFAULT_THEME;
  try {
    return parseTheme(store.getItem(THEME_STORAGE_KEY));
  } catch {
    return DEFAULT_THEME;
  }
}

/** Saves the theme. Returns false when the store is missing or refuses; the page still changes. */
export function saveTheme(theme: ThemeId, store: ThemeStore | undefined = browserThemeStore()): boolean {
  if (store === undefined) return false;
  try {
    store.setItem(THEME_STORAGE_KEY, theme);
    return true;
  } catch {
    return false;
  }
}

/** The part of the page element the theme sets. */
export interface ThemeRoot {
  dataset: Record<string, string | undefined>;
}

/** Marks the page with the theme: data-theme on the html element. */
export function applyTheme(root: ThemeRoot, theme: ThemeId): void {
  root.dataset.theme = theme;
}
