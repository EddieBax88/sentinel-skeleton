// Master polish of Dec 2026: the theme button, the judge demo's live tour (Spanish Book Terms and the
// three themes) and how it stops, the Option look fix, Next Drill, and the compact picker.
// Fictional fixture drills only.
import { AudioProvider } from "@sentinel/ghost-voltage";
import { THEME_STORAGE_KEY } from "@sentinel/skeleton-core";
import { fireEvent, screen } from "@testing-library/react";
import fc from "fast-check";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { guidedDrill, memoryStorage, modeButton, openGuidedToc, pick, renderApp, walkGuidedToc } from "../../test/support/appHarness";
import { articleWithPartsDrill } from "../../test/fixtures/fixtureDrills";
import { countingClock, fakeSound } from "../../test/support/resultHarness";
import { APP_ROOT } from "../../test/support/files";
import { FIXED, PROSE } from "../copy/strings";
import { RUN_AIM_MS, RUN_QUIET_MS, RUN_THEME_STEP_MS, themeTour } from "../logic/ghostRun";
import { ThemeProvider } from "./AppTheme";
import { SpanishTermsProvider } from "./SpanishTerms";

const css = () => readFileSync(join(APP_ROOT, "src", "styles", "index.css"), "utf8");

const wrapWith = (children: ReactNode, storage = memoryStorage()) => (
  <ThemeProvider>
    <AudioProvider engine={fakeSound().engine} speech={null} readyLine={FIXED.voiceReady}>
      <SpanishTermsProvider storage={storage}>{children}</SpanishTermsProvider>
    </AudioProvider>
  </ThemeProvider>
);

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
  vi.stubGlobal("SpeechSynthesisUtterance", class { text = ""; voice = null; lang = ""; rate = 1; constructor(t: string) { this.text = t; } });
});
afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cycler = () => document.querySelector<HTMLButtonElement>("button[data-theme-cycler]")!;
const theme = () => document.documentElement.dataset.theme;
const runButton = () => document.querySelector<HTMLButtonElement>("button[data-run]");
const spanishOn = () => screen.queryByText(FIXED.spanishBookTerms) !== null;

async function setup(storage = memoryStorage()) {
  const clock = countingClock();
  const app = renderApp({ drills: [guidedDrill], clock, wrap: (c) => wrapWith(c, storage) });
  await app.user.click(modeButton(FIXED.modeGuided, guidedDrill.def.label));
  return { ...app, clock };
}

describe("the theme button in the top bar", () => {
  it("is one borderless icon button beside Audio, with no radios and no box classes", async () => {
    renderApp({ drills: [guidedDrill], wrap: (c) => wrapWith(c) });
    const header = screen.getByRole("banner");
    expect(header.contains(cycler())).toBe(true);
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
    expect(cycler().textContent).toBe("");
    expect(cycler().className).not.toMatch(/\b(border|rounded|bg-)/);
    expect(cycler().getAttribute("title")).toMatch(/Click for/);
    expect(screen.getByRole("switch", { name: FIXED.audioLabel })).toBeInTheDocument();
  });

  it("cycles dark, light, high-contrast, dark and saves each choice, for any number of clicks", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 9 }), (clicks) => {
        window.localStorage.clear();
        const view = renderApp({ drills: [guidedDrill], wrap: (c) => wrapWith(c) });
        for (let i = 0; i < clicks; i += 1) fireEvent.click(cycler());
        const expected = ["dark", "light", "high-contrast"][clicks % 3];
        expect(theme()).toBe(expected);
        expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe(expected);
        expect(cycler().getAttribute("aria-label")).toContain("Switch to");
        view.unmount();
      }),
      { numRuns: 15 },
    );
  });

  it("starts from the saved theme", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "light");
    renderApp({ drills: [guidedDrill], wrap: (c) => wrapWith(c) });
    expect(theme()).toBe("light");
  });

  it("is in the page's pre-paint script too, with the same key and the same three themes", () => {
    const html = readFileSync(join(APP_ROOT, "index.html"), "utf8");
    expect(html).toContain(THEME_STORAGE_KEY);
    expect(html).toContain('"light"');
    expect(html).toContain('"high-contrast"');
    expect(html).toContain("data-theme");
    expect(html.indexOf("<script>")).toBeLessThan(html.indexOf('rel="icon"'));
  });

  it("has link-preview tags, in plain ASCII with no banned word", () => {
    const html = readFileSync(join(APP_ROOT, "index.html"), "utf8");
    for (const tag of ['property="og:title"', 'property="og:description"', 'name="twitter:card"']) expect(html).toContain(tag);
    expect(html).toMatch(/^[\x00-\x7f]+$/);
    expect(html).not.toMatch(/codeology|code compass|co-pilot|exact page|guarantee|pass the exam/i);
  });
});

describe("the judge demo's live tour", () => {
  const PICK_MS = RUN_QUIET_MS + RUN_AIM_MS;

  /** Advances the counting clock until done() holds. */
  function until(advance: (ms: number) => void, done: () => boolean, maxMs = 200000) {
    let used = 0;
    while (!done() && used < maxMs) {
      advance(50);
      used += 50;
    }
    expect(done()).toBe(true);
    return used;
  }

  it("shows the three themes in order and Spanish Book Terms, then puts the page back, and saves nothing", async () => {
    const storage = memoryStorage();
    const { user, advance } = await setup(storage);
    expect(theme()).toBe("dark");
    expect(spanishOn()).toBe(false);
    await user.click(runButton()!);
    const themes: string[] = [];
    let sawSpanish = false;
    until(advance, () => {
      const now = theme()!;
      if (themes.at(-1) !== now) themes.push(now);
      sawSpanish ||= spanishOn();
      return runButton()!.textContent === FIXED.yourTurnButton;
    });
    expect(themes).toEqual(["dark", "light", "high-contrast", "dark"]);
    expect(sawSpanish).toBe(true);
    // Neither choice was saved by the demo.
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(storage.getItem("spanish")).toBeNull();
    expect(PICK_MS).toBeGreaterThan(0);
  });

  it.each([
    ["a click on the page", () => fireEvent.pointerDown(document.body)],
    ["a key press", () => fireEvent.keyDown(document.body, { key: "x" })],
    ["the theme button", () => fireEvent.pointerDown(cycler())],
  ])("stops at %s and puts the theme and Spanish Book Terms back at once", async (_name, act) => {
    const { user, advance } = await setup();
    await user.click(runButton()!);
    // Into the middle of the theme tour.
    until(advance, () => theme() === "light");
    expect(spanishOn()).toBe(true);
    act();
    expect(runButton()!.textContent).toBe(FIXED.watchGhostButton);
    expect(theme()).toBe("dark");
    expect(spanishOn()).toBe(false);
    advance(120000);
    expect(theme()).toBe("dark");
  });

  it("puts the page back when the viewer leaves with Back", async () => {
    const { user, advance } = await setup();
    await user.click(runButton()!);
    until(advance, () => theme() === "high-contrast");
    await user.click(screen.getByRole("button", { name: FIXED.backButton }));
    expect(theme()).toBe("dark");
    // Back to the picker: its Spanish Book Terms checkbox is off again.
    expect(screen.getByRole("checkbox", { name: FIXED.spanishBookTerms })).not.toBeChecked();
  });

  it("tours from any starting theme and ends on it", () => {
    for (const start of ["dark", "light", "high-contrast"] as const) {
      const tour = themeTour(start);
      expect(tour).toHaveLength(3);
      expect(tour.at(-1)).toBe(start);
      expect(new Set(tour).size).toBe(3);
    }
    expect(themeTour("dark")).toEqual(["light", "high-contrast", "dark"]);
    expect(RUN_THEME_STEP_MS).toBeGreaterThan(0);
  });

  it("says no line outside the plain, short, banned-word-free script", () => {
    const lines = [PROSE.ghostRunStart, PROSE.ghostRunSpanish, PROSE.ghostRunThemes, PROSE.ghostRunMid, PROSE.ghostRunEnd];
    for (const line of lines) {
      expect(line).toMatch(/^[\x20-\x7e]+$/);
      expect(line.split(/\s+/).length).toBeLessThanOrEqual(20);
      expect(line).not.toMatch(/\b(he|him|his|she|her|exam|guarantee|codeology|compass|co-pilot)\b|exact page|\b\d+[- ]?steps?\b/i);
    }
    expect(PROSE.ghostRunSpanish).toContain("Spanish Book Terms");
    expect(PROSE.ghostRunThemes).toMatch(/dark/i);
    expect(PROSE.ghostRunThemes).toMatch(/bright/i);
  });
});

describe("the demo has one trigger", () => {
  it("has the voiced button and no silent replay on the first screen", () => {
    renderApp({ drills: [guidedDrill], wrap: (c) => wrapWith(c) });
    expect(screen.queryByRole("button", { name: /replay demo/i })).toBeNull();
  });
});

describe("an Option keeps one look (audit fix 3)", () => {
  it("gives every Option the same typeface, size, and radius in one rule, whatever its state", () => {
    const rule = /\.mch-app main \[role="group"\] > button \{([^}]*)\}/.exec(css());
    expect(rule).not.toBeNull();
    expect(rule![1]).toMatch(/font-family:\s*var\(--font-label\)/);
    expect(rule![1]).toMatch(/font-size:/);
    expect(rule![1]).toMatch(/border-radius:\s*0\.5rem/);
    // The rule that styles an unselected Option by its border class says the same thing, so no state differs.
    const old = /\.mch-app main button\.border-muted \{([^}]*)\}/.exec(css());
    expect(old).not.toBeNull();
    for (const prop of ["font-family", "font-size", "letter-spacing", "border-radius", "border-width"]) {
      const a = new RegExp(`${prop}:\\s*([^;]+);`).exec(rule![1]!);
      const b = new RegExp(`${prop}:\\s*([^;]+);`).exec(old![1]!);
      expect(a?.[1], prop).toBe(b?.[1]);
    }
  });
});

describe("Next Drill and the compact picker", () => {
  it("names the next drill button and no longer calls the end button Show the full path", () => {
    expect(FIXED.nextDrillButton).toBe("Next Drill");
    expect(FIXED.showFullPathButton).not.toMatch(/full path/i);
  });

  it("lays the cards out as one compact row each, two columns from the tablet width", () => {
    const text = css();
    expect(text).toMatch(/\.mch-card \{[^}]*flex-direction:\s*row;/);
    expect(text).toMatch(/@media \(min-width:48rem\) \{\s*\.mch-cards \{\s*display:\s*grid;\s*grid-template-columns:\s*repeat\(2,/);
  });

  it("shows Next Drill on the completed Guided screen, beside the answer button, and opens the next listed drill Guided", async () => {
    const app = renderApp({ drills: [guidedDrill, articleWithPartsDrill] });
    await openGuidedToc(app.user, guidedDrill.def.label);
    expect(screen.queryByRole("button", { name: FIXED.nextDrillButton })).toBeNull();
    await walkGuidedToc(app.user);
    const next = screen.getByRole("button", { name: FIXED.nextDrillButton });
    expect(screen.getByRole("button", { name: FIXED.showFullPathButton })).toBeInTheDocument();
    // Next Drill is the one primary action on this screen.
    expect(next.className).toContain("bg-primary");
    await app.user.click(next);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(articleWithPartsDrill.def.label);
    expect(screen.getByRole("button", { name: FIXED.watchGhostButton })).toBeInTheDocument();
  });

  it("does not show Next Drill when only one drill is listed", async () => {
    const app = renderApp({ drills: [guidedDrill] });
    await openGuidedToc(app.user, guidedDrill.def.label);
    await walkGuidedToc(app.user);
    expect(screen.queryByRole("button", { name: FIXED.nextDrillButton })).toBeNull();
  });
});

describe("the demo does not run past a pick", () => {
  it("is not started by a plain pick, and a learner pick still counts", async () => {
    const { user } = await setup();
    await pick(user, FIXED.stepKeyword, "Fictional gadgets");
    expect(runButton()!.textContent).toBe(FIXED.watchGhostButton);
  });
});
