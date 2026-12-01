import { cleanup, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App, shippedEntries } from "../App";
import { ThemeProvider } from "./ThemeProvider";

// Validates: Requirement 6.9, 8.4 (D24)
// Every control on the Live screen (grid inputs, Presets, Method choice, theme choice, link) carries the
// 44 pixel target classes and the 8 pixel gap. The shared Audio switch and the pill links take their 44 pixel
// target from the package stylesheet (founder change of Nov 30, 2026), so the second test reads that file.

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

beforeEach(() => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }),
  });
});
afterEach(cleanup);

const CONTROL = "button, input, select, textarea, a[href], [role=radio]";

function gapOf(el: Element): number {
  let best = 0;
  for (const t of (el.getAttribute("class") ?? "").split(/\s+/)) {
    const m = /^(?:gap|gap-x|gap-y)-(\d+(?:\.\d+)?)$/.exec(t);
    if (m) best = Math.max(best, Number(m[1]) * 4);
  }
  return best;
}

describe("targets on the Live screen", () => {
  it("every control has a minimum height of 44 pixels, and a minimum width unless it is a text link", () => {
    const { container } = render(
      <ThemeProvider>
        <App entries={shippedEntries()} buildMode="test" />
      </ThemeProvider>,
    );
    const controls = Array.from(container.querySelectorAll<HTMLElement>(CONTROL));
    expect(controls.length).toBeGreaterThan(10);
    for (const el of controls) {
      if (el.closest("label.gv-audio") !== null || el.matches("a.gv-app")) continue;
      const cls = el.getAttribute("class") ?? "";
      expect(cls, el.outerHTML.slice(0, 90)).toMatch(/min-h-\[44px\]|min-h-11\b/);
      if (!el.matches("a[href]")) expect(cls, el.outerHTML.slice(0, 90)).toMatch(/min-w-\[44px\]|min-w-11\b/);
    }
    expect(screen.getAllByRole("radio").length).toBeGreaterThan(0);
  });

  it("the Audio switch and the pill links are on the Live screen and take their 44 pixel target from the package stylesheet", () => {
    const { container } = render(
      <ThemeProvider>
        <App entries={shippedEntries()} buildMode="test" />
      </ThemeProvider>,
    );
    expect(container.querySelector("label.gv-audio input[role=switch]")).not.toBeNull();
    expect(container.querySelectorAll("a.gv-app").length).toBeGreaterThan(0);
    const css = readFileSync(join(process.cwd(), "..", "packages", "ghost-voltage", "src", "ghost-voltage.css"), "utf8");
    const rule = (selector: string): string => {
      const start = css.indexOf(`${selector} {`);
      expect(start, selector).toBeGreaterThanOrEqual(0);
      return css.slice(start, css.indexOf("}", start));
    };
    expect(rule(".gv-audio")).toMatch(/min-height:\s*44px/);
    expect(rule(".gv-audio")).toMatch(/min-width:\s*44px/);
    expect(rule(".gv-app")).toMatch(/min-height:\s*44px/);
  });

  it("neighbors sit at least 8 pixels apart: each group of two or more controls has a gap of 8 pixels or more", () => {
    const { container } = render(
      <ThemeProvider>
        <App entries={shippedEntries()} buildMode="test" />
      </ThemeProvider>,
    );
    const parents = new Set<Element>();
    for (const el of Array.from(container.querySelectorAll(CONTROL))) {
      // The nearest ancestor that lays children out in a flex or grid holds the gap.
      let p = el.parentElement;
      while (p && !/\b(?:flex|grid)\b/.test(p.getAttribute("class") ?? "")) p = p.parentElement;
      if (p) parents.add(p);
    }
    const crowded = Array.from(parents).filter((p) => p.querySelectorAll(CONTROL).length > 1);
    expect(crowded.length).toBeGreaterThan(0);
    for (const p of crowded) {
      const direct = Array.from(p.children).filter((c) => c.matches(CONTROL) || c.querySelector(CONTROL)).length;
      if (direct > 1) expect(gapOf(p), (p.getAttribute("class") ?? "").slice(0, 90)).toBeGreaterThanOrEqual(8);
    }
  });
});
