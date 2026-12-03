// Theme rule (changed Dec 2026): three themes, dark, light, and high-contrast, from the shared
// kit in @sentinel/skeleton-core. The page starts with the saved theme, or dark when none is saved.
// The only thing the app saves is this one choice.
import { DEFAULT_THEME, nextTheme, type ThemeId } from "@sentinel/skeleton-core";

export type { ThemeId };

export const INITIAL_THEME: ThemeId = DEFAULT_THEME;

export { nextTheme };

export const themeReducer = (_prev: ThemeId, next: ThemeId): ThemeId => next;
