import { ANNOUNCE } from "../copy/strings";
import { useAnnouncer } from "./providers";
import { RadioChoice } from "./RadioChoice";
import type { RadioChoiceOption } from "./RadioChoice";
import { useTheme } from "./ThemeProvider";
import type { ThemeId } from "../logic/theme";

const OPTIONS: readonly RadioChoiceOption<ThemeId>[] = [
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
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
