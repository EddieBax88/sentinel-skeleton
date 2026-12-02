import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

// The shared theme switch: one icon button that steps through the themes. It holds no color and
// no storage. The host app says how to read, step, and save, and sets the tokens the page reads.

export interface ThemeControl {
  /** The theme in use. */
  readonly theme: string;
  /** Sets the theme and asks the host to save it. */
  readonly setTheme: (next: string) => void;
  /** Shows a theme without saving it: for a demo that puts the choice back when it ends. */
  readonly previewTheme: (next: string) => void;
  /** Moves to the next theme in the host's cycle. */
  readonly cycle: () => void;
}

const NOOP_CONTROL: ThemeControl = { theme: "", setTheme: () => {}, previewTheme: () => {}, cycle: () => {} };

const ThemeControlContext = createContext<ThemeControl>(NOOP_CONTROL);

export interface ThemeProviderProps {
  /** Called once on first render for the starting theme. */
  readonly initial: () => string;
  /** The theme after the given one. */
  readonly next: (current: string) => string;
  /** Called after every change, and once on mount: apply the theme to the page. Save it only when save is true. */
  readonly commit: (theme: string, save: boolean) => void;
  readonly children: ReactNode;
}

/** Holds the theme for the page and calls commit whenever it changes. */
export function ThemeProvider({ initial, next, commit, children }: ThemeProviderProps) {
  const [theme, setThemeState] = useState<string>(initial);
  const save = useRef(true);
  useLayoutEffect(() => {
    commit(theme, save.current);
    // commit is the host's stable function; only a theme change should run it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme]);
  const setTheme = useCallback((value: string) => {
    save.current = true;
    setThemeState(value);
  }, []);
  const previewTheme = useCallback((value: string) => {
    save.current = false;
    setThemeState(value);
  }, []);
  const cycle = useCallback(() => {
    save.current = true;
    setThemeState((t) => next(t));
  }, [next]);
  const value = useMemo<ThemeControl>(
    () => ({ theme, setTheme, previewTheme, cycle }),
    [theme, setTheme, previewTheme, cycle],
  );
  return <ThemeControlContext.Provider value={value}>{children}</ThemeControlContext.Provider>;
}

/** The theme, the setter, and the cycle step for the page. */
export function useThemeControl(): ThemeControl {
  return useContext(ThemeControlContext);
}

const ICON_PROPS = {
  "aria-hidden": true,
  focusable: false,
  viewBox: "0 0 24 24",
  width: 24,
  height: 24,
  className: "pointer-events-none",
} as const;

/** Crescent moon, for the dark theme. */
function MoonIcon() {
  return (
    <svg {...ICON_PROPS} data-icon="moon">
      <path fill="currentColor" d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
    </svg>
  );
}

/** Sun with eight rays, for the light theme. */
function SunIcon() {
  return (
    <svg {...ICON_PROPS} data-icon="sun">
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

/** A circle with the right half filled, for the high-contrast theme. */
function HalfCircleIcon() {
  return (
    <svg {...ICON_PROPS} data-icon="half">
      <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="2" />
      <path fill="currentColor" d="M12 3.5a8.5 8.5 0 0 1 0 17z" />
    </svg>
  );
}

function iconFor(theme: string): ReactNode {
  if (theme === "light") return <SunIcon />;
  if (theme === "high-contrast") return <HalfCircleIcon />;
  return <MoonIcon />;
}

export interface ThemeCyclerProps {
  /** The theme in use. Picks the icon: light is a sun, high-contrast a half circle, anything else a moon. */
  readonly theme: string;
  /** Accessible name: says what is on now and what a click gives. */
  readonly label: string;
  /** Tooltip text. */
  readonly title: string;
  readonly onCycle: () => void;
  readonly className?: string;
}

/** One borderless icon button. The host's CSS draws its size and color. */
export function ThemeCycler({ theme, label, title, onCycle, className }: ThemeCyclerProps) {
  return (
    <button
      type="button"
      data-theme-cycler=""
      data-theme-now={theme}
      aria-label={label}
      title={title}
      onClick={onCycle}
      className={className === undefined ? "sk-theme-cycler" : `sk-theme-cycler ${className}`}
    >
      {iconFor(theme)}
    </button>
  );
}
