// Helpers for the one theme button (Dec 2026). It replaces the two-radio Theme group.
import { fireEvent } from "@testing-library/react";

export type ThemeName = "dark" | "light" | "high-contrast";

/** The theme button in the top bar. */
export const themeButton = (): HTMLButtonElement => {
  const found = document.querySelector<HTMLButtonElement>("button[data-theme-cycler]");
  if (found === null) throw new Error("no theme button on the page");
  return found;
};

/** The theme the page has now. */
export const pageTheme = (): string | undefined => document.documentElement.dataset.theme;

/** Clicks the theme button until the page has the named theme (at most three clicks). */
export function goToTheme(target: ThemeName): void {
  for (let i = 0; i < 3 && pageTheme() !== target; i += 1) fireEvent.click(themeButton());
  if (pageTheme() !== target) throw new Error(`the theme button never reached ${target}`);
}
