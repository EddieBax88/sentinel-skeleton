import { applyTheme, parseTheme, readSavedTheme, nextTheme, saveTheme } from "@sentinel/skeleton-core";
import { ThemeProvider as ThemeHost, useThemeControl } from "@sentinel/trail-rung";
import type { ReactNode } from "react";
import type { ThemeId } from "../logic/theme";

export interface ThemeContextValue {
  theme: ThemeId;
  setTheme: (t: ThemeId) => void;
}

const initial = () => readSavedTheme();
const next = (current: string) => nextTheme(parseTheme(current));

/** Sets data-theme on the page. Saves the choice only when the viewer made it (not for a demo preview). */
function commit(theme: string, save: boolean) {
  const id = parseTheme(theme);
  applyTheme(document.documentElement, id);
  if (save) saveTheme(id);
}

/** Holds the theme (dark, light, or high-contrast) for the page. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <ThemeHost initial={initial} next={next} commit={commit}>
      {children}
    </ThemeHost>
  );
}

export function useTheme(): ThemeContextValue & { previewTheme: (t: ThemeId) => void; cycle: () => void } {
  const control = useThemeControl();
  return {
    theme: parseTheme(control.theme),
    setTheme: control.setTheme,
    previewTheme: control.previewTheme,
    cycle: control.cycle,
  };
}

export default ThemeProvider;
