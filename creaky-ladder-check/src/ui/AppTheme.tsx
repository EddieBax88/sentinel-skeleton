import {
  THEME_NAMES,
  applyTheme,
  cyclerLabel,
  nextTheme,
  parseTheme,
  readSavedTheme,
  saveTheme,
} from "@sentinel/skeleton-core";
import { ThemeCycler, ThemeProvider as ThemeHost, useThemeControl } from "@sentinel/trail-rung";
import type { ReactNode } from "react";

const initial = () => readSavedTheme();
const next = (current: string) => nextTheme(parseTheme(current));

/** Sets data-theme on the page and saves the choice (one key), whenever the theme changes. */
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

/** The one icon button. Each click says the new theme through the polite live region the host gives. */
export function ThemeButton({ announce }: { announce: (text: string) => void }) {
  const { theme, cycle } = useThemeControl();
  const id = parseTheme(theme);
  const { label, title } = cyclerLabel(id);
  return (
    <ThemeCycler
      theme={id}
      label={label}
      title={title}
      onCycle={() => {
        announce(`${THEME_NAMES[nextTheme(id)]} theme on.`);
        cycle();
      }}
    />
  );
}
