import { ANNOUNCE, FIXED } from "../copy/strings";
import { useAnnouncer } from "./providers";
import { RadioChoice } from "./RadioChoice";
import type { RadioChoiceOption } from "./RadioChoice";
import { useTheme } from "./ThemeProvider";
import type { ThemeId } from "../logic/theme";

const ICON_PROPS = {
  "aria-hidden": true,
  focusable: false,
  viewBox: "0 0 24 24",
  className: "pointer-events-none h-6 w-6 shrink-0",
} as const;

/** Crescent moon, inline SVG, hidden from assistive technology. */
function MoonIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path fill="currentColor" d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
    </svg>
  );
}

/** Sun with eight rays, inline SVG, hidden from assistive technology. */
function SunIcon() {
  return (
    <svg {...ICON_PROPS}>
      <circle cx="12" cy="12" r="4.5" fill="currentColor" />
      <path
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"
      />
    </svg>
  );
}

const OPTIONS: readonly RadioChoiceOption<ThemeId>[] = [
  { value: "dark", label: FIXED.themeDark, ariaLabel: FIXED.themeDark, title: FIXED.themeDark, icon: <MoonIcon /> },
  { value: "light", label: FIXED.themeLight, ariaLabel: FIXED.themeLight, title: FIXED.themeLight, icon: <SunIcon /> },
];

/** Theme radio group. Choosing the selected theme does nothing and announces nothing. */
export function ThemeChanger() {
  const { theme, setTheme } = useTheme();
  const announce = useAnnouncer();

  function onChange(next: ThemeId) {
    if (next === theme) return;
    setTheme(next);
    announce(next === "dark" ? ANNOUNCE.darkThemeOn : ANNOUNCE.lightThemeOn);
  }

  return <RadioChoice<ThemeId> label="Theme" options={OPTIONS} value={theme} onChange={onChange} />;
}

export default ThemeChanger;
