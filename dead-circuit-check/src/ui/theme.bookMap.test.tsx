import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App, shippedEntries } from "../App";
import { FIXED } from "../copy/strings";
import { stripMarkers } from "../../test/support/bookMapScreen";
import { makeFakeTicker, setReducedMotion } from "../../test/support/fakeTicker";
import { TickContext } from "./providers";
import { ThemeProvider } from "./ThemeProvider";

// DU-D13. Validates: Requirements 1.11, 9.2
// Dark on load, then light: every --rung-* name book-map.css reads is set; the markers stay; no sweep.

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

beforeEach(() => setReducedMotion(true));
afterEach(() => {
  cleanup();
  setReducedMotion(false);
  document.documentElement.removeAttribute("data-theme");
});

const bookCss = readFileSync(resolve(process.cwd(), "../packages/book-map/src/book-map.css"), "utf8");
const indexCss = readFileSync(resolve(process.cwd(), "src/styles/index.css"), "utf8");

describe("DU-D13: both themes", () => {
  it("sets under :root every --rung-* name the Book map reads", () => {
    const names = [...new Set([...bookCss.matchAll(/var\((--rung-[a-z-]+)\)/g)].map((m) => m[1]!))];
    expect(names.length).toBeGreaterThan(0);
    const root = /:root\s*\{([^}]*)\}/.exec(indexCss)![1]!;
    for (const n of names) expect(root).toMatch(new RegExp(`${n}:\\s*var\\(--(?:color|font)-[a-z-]+\\);`));
  });

  it("keeps the markers and starts no sweep when the theme changes", () => {
    const ticker = makeFakeTicker();
    render(
      <TickContext.Provider value={ticker}>
        <ThemeProvider>
          <App entries={shippedEntries()} buildMode="test" />
        </ThemeProvider>
      </TickContext.Provider>,
    );
    expect(document.documentElement.getAttribute("data-theme") ?? "dark").toBe("dark");
    const before = stripMarkers();
    const started = ticker.started.length;
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Theme" })).getByRole("radio", { name: FIXED.themeLight }));
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(stripMarkers()).toEqual(before);
    expect(ticker.started.length).toBe(started);
    expect(screen.getByRole("radio", { name: FIXED.modeLive })).toHaveAttribute("aria-checked", "true");
  });
});
