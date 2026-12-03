import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fc from "fast-check";
import { THEME_STORAGE_KEY } from "@sentinel/skeleton-core";
import { ANNOUNCE } from "../copy/strings";
import { AnnouncerContext } from "./providers";
import { ThemeChanger } from "./ThemeChanger";
import { ThemeProvider } from "./ThemeProvider";

function mockMatchMedia(prefersDark: boolean) {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes("dark") ? prefersDark : !prefersDark,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

function Sibling() {
  const [n, setN] = useState(0);
  return (
    <button type="button" data-testid="sib" onClick={() => setN(n + 1)}>
      count {n}
    </button>
  );
}

function setup(messages: string[] = []) {
  return render(
    <AnnouncerContext.Provider value={(m) => messages.push(m)}>
      <ThemeProvider>
        <ThemeChanger />
        <Sibling />
      </ThemeProvider>
    </AnnouncerContext.Provider>,
  );
}

const button = () => document.querySelector<HTMLButtonElement>("button[data-theme-cycler]")!;
const theme = () => document.documentElement.dataset.theme;
const saved = () => window.localStorage.getItem(THEME_STORAGE_KEY);

// Requirement change of Dec 2026: one borderless icon button steps through three themes (dark, light,
// high-contrast) and the choice is saved on the device. It replaces the two-radio Theme group.
describe("ThemeChanger", () => {
  beforeEach(() => {
    delete document.documentElement.dataset.theme;
    window.localStorage.clear();
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it.each([true, false])("loads dark with nothing saved when system prefers dark = %s", (prefersDark) => {
    mockMatchMedia(prefersDark);
    setup();
    expect(theme()).toBe("dark");
    expect(button().getAttribute("data-theme-now")).toBe("dark");
  });

  it("loads the saved theme", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "high-contrast");
    setup();
    expect(theme()).toBe("high-contrast");
    expect(button().getAttribute("data-theme-now")).toBe("high-contrast");
  });

  it("is one borderless icon button with a name that says what is on and what is next, a tooltip, and no radios", () => {
    const { container } = setup();
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
    expect(screen.getAllByRole("button", { name: /^Theme:/ })).toHaveLength(1);
    const b = button();
    expect(b).toHaveAccessibleName("Theme: Dark Industrial. Switch to Crisp Daylight.");
    expect(b.getAttribute("title")).toBe("Dark Industrial theme. Click for Crisp Daylight.");
    expect(b.querySelectorAll("svg")).toHaveLength(1);
    expect(b.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true");
    expect(b.textContent).toBe("");
    expect(container.querySelectorAll("img").length).toBe(0);
  });

  it("cycles dark, light, high-contrast, then back to dark, with a new icon each time", () => {
    setup();
    const icons: Array<string | null | undefined> = [];
    const seen: Array<string | undefined> = [theme()];
    for (let i = 0; i < 3; i += 1) {
      icons.push(button().querySelector("svg")?.getAttribute("data-icon"));
      fireEvent.click(button());
      seen.push(theme());
    }
    expect(seen).toEqual(["dark", "light", "high-contrast", "dark"]);
    expect(icons).toEqual(["moon", "sun", "half"]);
  });

  it("announces politely each theme that comes on", () => {
    const messages: string[] = [];
    setup(messages);
    fireEvent.click(button());
    fireEvent.click(button());
    fireEvent.click(button());
    expect(messages).toEqual([ANNOUNCE.lightThemeOn, ANNOUNCE.highContrastThemeOn, ANNOUNCE.darkThemeOn]);
  });

  it("saves only the theme, under one key, and no cookie", () => {
    const cookie = vi.spyOn(document, "cookie", "set");
    setup();
    fireEvent.click(button());
    expect(saved()).toBe("light");
    expect(window.localStorage.length).toBe(1);
    expect(cookie).not.toHaveBeenCalled();
  });

  it("saves the theme after any number of clicks, and a new page loads it", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 8 }), (clicks) => {
        window.localStorage.clear();
        const first = setup();
        for (let i = 0; i < clicks; i += 1) fireEvent.click(button());
        const expected = ["dark", "light", "high-contrast"][clicks % 3];
        expect(theme()).toBe(expected);
        expect(saved()).toBe(clicks === 0 ? "dark" : expected);
        first.unmount();
        delete document.documentElement.dataset.theme;
        const second = setup();
        expect(theme()).toBe(expected);
        second.unmount();
      }),
      { numRuns: 20 },
    );
  });

  it("leaves sibling calculator state unchanged", () => {
    setup();
    fireEvent.click(screen.getByTestId("sib"));
    fireEvent.click(screen.getByTestId("sib"));
    fireEvent.click(button());
    expect(screen.getByTestId("sib").textContent).toBe("count 2");
  });
});
