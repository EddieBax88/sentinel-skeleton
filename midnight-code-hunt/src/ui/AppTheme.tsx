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
import { TARGET_CLASS } from "./layout";
import { useAnnouncer } from "./providers";

const initial = () => readSavedTheme();
const next = (current: string) => nextTheme(parseTheme(current));

/** Sets data-theme on the page and saves the choice, whenever the theme changes. */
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

/** The one icon button beside the Audio switch. Each click says the new theme through the live region. */
export function AppThemeCycler() {
  const { theme, cycle } = useThemeControl();
  const announce = useAnnouncer();
  const id = parseTheme(theme);
  const { label, title } = cyclerLabel(id);
  return (
    <ThemeCycler
      theme={id}
      label={label}
      title={title}
      className={TARGET_CLASS}
      onCycle={() => {
        announce(`${THEME_NAMES[nextTheme(id)]} theme on.`);
        cycle();
      }}
    />
  );
}
