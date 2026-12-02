import { THEME_NAMES, cyclerLabel, nextTheme } from "@sentinel/skeleton-core";
import { ThemeCycler } from "@sentinel/trail-rung";
import { ANNOUNCE } from "../copy/strings";
import { TARGET_CLASS } from "./layout";
import { useAnnouncer } from "./providers";
import { useTheme } from "./ThemeProvider";
import type { ThemeId } from "../logic/theme";

const ANNOUNCED: Record<ThemeId, string> = {
  dark: ANNOUNCE.darkThemeOn,
  light: ANNOUNCE.lightThemeOn,
  "high-contrast": ANNOUNCE.highContrastThemeOn,
};

/**
 * The one borderless icon button beside Audio. Each click moves to the next of the three themes
 * and says which one is on through the live region.
 */
export function ThemeChanger() {
  const { theme, cycle } = useTheme();
  const announce = useAnnouncer();
  const { label, title } = cyclerLabel(theme);
  return (
    <ThemeCycler
      theme={theme}
      label={label}
      title={title}
      className={TARGET_CLASS}
      onCycle={() => {
        announce(ANNOUNCED[nextTheme(theme)] ?? `${THEME_NAMES[nextTheme(theme)]} theme on.`);
        cycle();
      }}
    />
  );
}

export default ThemeChanger;
