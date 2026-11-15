// Theme rule: pure helpers only. No storage, no cookie, no matchMedia read.
// Dark is always the Active_Theme on load.

export type ThemeId = "dark" | "light";

export const INITIAL_THEME: ThemeId = "dark";

export const THEME_ORDER: readonly ThemeId[] = ["dark", "light"];

export type ThemeArrowKey = "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown";

export const themeReducer = (_prev: ThemeId, next: ThemeId): ThemeId => next;

/** Left and Up move to the previous theme, Right and Down to the next. Wraps at both ends. */
export function nextThemeOnArrow(current: ThemeId, key: ThemeArrowKey): ThemeId {
  const count = THEME_ORDER.length;
  const index = Math.max(0, THEME_ORDER.indexOf(current));
  const step = key === "ArrowRight" || key === "ArrowDown" ? 1 : -1;
  return THEME_ORDER[(index + step + count) % count];
}

export function applyTheme(root: HTMLElement, t: ThemeId): void {
  root.dataset.theme = t;
}
