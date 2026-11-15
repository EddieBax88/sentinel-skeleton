import { createContext, useContext, useLayoutEffect, useReducer } from "react";
import type { ReactNode } from "react";
import { INITIAL_THEME, applyTheme, themeReducer } from "../logic/theme";
import type { ThemeId } from "../logic/theme";

export interface ThemeContextValue {
  theme: ThemeId;
  setTheme: (t: ThemeId) => void;
}

export const ThemeContext = createContext<ThemeContextValue>({
  theme: INITIAL_THEME,
  setTheme: () => {},
});

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

/** Holds the Active_Theme in memory only. Starts dark. No storage, cookie, or matchMedia. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useReducer(themeReducer, INITIAL_THEME);

  useLayoutEffect(() => {
    applyTheme(document.documentElement, theme);
  }, [theme]);

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export default ThemeProvider;
