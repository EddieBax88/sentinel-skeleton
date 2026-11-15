import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ANNOUNCE, FIXED } from "../copy/strings";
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

const radios = () => screen.getAllByRole("radio");
const theme = () => document.documentElement.dataset.theme;

describe("ThemeChanger", () => {
  beforeEach(() => {
    delete document.documentElement.dataset.theme;
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it.each([true, false])("loads dark when system prefers dark = %s", (prefersDark) => {
    mockMatchMedia(prefersDark);
    setup();
    expect(theme()).toBe("dark");
    expect(radios()[0]!.getAttribute("aria-checked")).toBe("true");
  });

  it("shows a moon and a sun icon with names and tooltips instead of words", () => {
    const { container } = setup();
    const [dark, light] = radios();
    expect(dark).toHaveAccessibleName(FIXED.themeDark);
    expect(light).toHaveAccessibleName(FIXED.themeLight);
    expect(dark!.getAttribute("title")).toBe(FIXED.themeDark);
    expect(light!.getAttribute("title")).toBe(FIXED.themeLight);
    for (const r of [dark!, light!]) {
      const svg = r.querySelector("svg");
      expect(svg).not.toBeNull();
      expect(svg!.getAttribute("aria-hidden")).toBe("true");
      expect(r.textContent).not.toMatch(/Dark|Light/);
    }
    expect(container.querySelectorAll("img").length).toBe(0);
    // Non-color indicator of the selected choice stays.
    const marks = screen.getAllByTestId("radio-check").map((m) => m.textContent);
    expect(marks).toEqual(["\u2713", ""]);
  });

  it("switches the document theme on choice", () => {
    setup();
    fireEvent.click(radios()[1]!);
    expect(theme()).toBe("light");
    fireEvent.click(radios()[0]!);
    expect(theme()).toBe("dark");
  });

  it("wraps with the keyboard", () => {
    setup();
    fireEvent.keyDown(radios()[0]!, { key: "ArrowLeft" });
    expect(theme()).toBe("light");
    fireEvent.keyDown(radios()[1]!, { key: "ArrowRight" });
    expect(theme()).toBe("dark");
  });

  it("announces politely, and not when the selected theme is chosen again", () => {
    const messages: string[] = [];
    setup(messages);
    fireEvent.click(radios()[1]!);
    expect(messages).toEqual([ANNOUNCE.lightThemeOn]);
    fireEvent.click(radios()[1]!);
    expect(messages).toHaveLength(1);
    fireEvent.click(radios()[0]!);
    expect(messages).toEqual([ANNOUNCE.lightThemeOn, ANNOUNCE.darkThemeOn]);
  });

  it("writes no storage and no cookie", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    const cookie = vi.spyOn(document, "cookie", "set");
    setup();
    fireEvent.click(radios()[1]!);
    fireEvent.keyDown(radios()[1]!, { key: "ArrowRight" });
    expect(setItem).not.toHaveBeenCalled();
    expect(cookie).not.toHaveBeenCalled();
  });

  it("leaves sibling calculator state unchanged", () => {
    setup();
    fireEvent.click(screen.getByTestId("sib"));
    fireEvent.click(screen.getByTestId("sib"));
    fireEvent.click(radios()[1]!);
    expect(screen.getByTestId("sib").textContent).toBe("count 2");
  });
});
