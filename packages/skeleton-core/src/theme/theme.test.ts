import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_THEME,
  THEME_IDS,
  THEME_NAMES,
  THEME_STORAGE_KEY,
  applyTheme,
  cyclerLabel,
  isThemeId,
  nextTheme,
  parseTheme,
  readSavedTheme,
  saveTheme,
  type ThemeStore,
} from "./theme.js";

function memoryStore(): ThemeStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  };
}

const themeArb = fc.constantFrom(...THEME_IDS);

describe("theme ids and cycle", () => {
  it("has exactly dark, light, high-contrast, in that order, and dark is the default", () => {
    expect([...THEME_IDS]).toEqual(["dark", "light", "high-contrast"]);
    expect(DEFAULT_THEME).toBe("dark");
  });

  it("three clicks from any theme return to it, and every click changes the theme", () => {
    fc.assert(
      fc.property(themeArb, (t) => {
        expect(nextTheme(t)).not.toBe(t);
        expect(nextTheme(nextTheme(nextTheme(t)))).toBe(t);
      }),
    );
  });

  it("a full cycle from dark visits all three themes once", () => {
    const seen = [DEFAULT_THEME, nextTheme(DEFAULT_THEME), nextTheme(nextTheme(DEFAULT_THEME))];
    expect(new Set(seen).size).toBe(3);
    expect(seen).toEqual(["dark", "light", "high-contrast"]);
  });

  it("parseTheme keeps the three ids and sends everything else to the default", () => {
    fc.assert(
      fc.property(fc.anything(), (v) => {
        const parsed = parseTheme(v);
        expect(isThemeId(parsed)).toBe(true);
        expect(parsed).toBe(isThemeId(v) ? v : DEFAULT_THEME);
      }),
    );
  });
});

describe("cycler words", () => {
  it("name the current theme and the next one, in plain ASCII", () => {
    for (const t of THEME_IDS) {
      const { label, title } = cyclerLabel(t);
      expect(label).toContain(THEME_NAMES[t]);
      expect(label).toContain(THEME_NAMES[nextTheme(t)]);
      expect(title).toContain(THEME_NAMES[nextTheme(t)]);
      expect(label + title).toMatch(/^[\x20-\x7e]+$/);
    }
  });
});

describe("saved theme", () => {
  it("round-trips every theme under the one key", () => {
    fc.assert(
      fc.property(themeArb, (t) => {
        const store = memoryStore();
        expect(saveTheme(t, store)).toBe(true);
        expect(store.data.get(THEME_STORAGE_KEY)).toBe(t);
        expect(readSavedTheme(store)).toBe(t);
      }),
    );
  });

  it("reads the default from an empty, corrupt, or throwing store", () => {
    const empty = memoryStore();
    expect(readSavedTheme(empty)).toBe("dark");
    empty.data.set(THEME_STORAGE_KEY, "purple");
    expect(readSavedTheme(empty)).toBe("dark");
    const throwing: ThemeStore = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(readSavedTheme(throwing)).toBe("dark");
    expect(saveTheme("light", throwing)).toBe(false);
    expect(saveTheme("light", undefined)).toBe(false);
  });
});

describe("applyTheme", () => {
  it("sets data-theme on the root", () => {
    const root = { dataset: {} as Record<string, string | undefined> };
    applyTheme(root, "high-contrast");
    expect(root.dataset.theme).toBe("high-contrast");
  });
});
