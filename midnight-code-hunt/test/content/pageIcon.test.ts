// @vitest-environment node
import { describe, expect, it } from "vitest";
import { join, resolve } from "node:path";
import { APP_ROOT, read } from "../support/files";
import {
  filledCells,
  iconElements,
  nonWholeNumbers,
  pathPoints,
  themeBlock,
  thinRuns,
  tokenValue,
} from "../support/pageIcon";

// MU-D10. Validates: Requirements 7.1, 7.2, 9.13
// The page icon of both apps: one rect and one path, whole-number coordinates only, no text element,
// every bar at least 2 units wide, a path of its own in each file (changed Dec 2026), and fill values equal to the named
// tokens of each app's theme.css, read at test time.

const REPO = resolve(APP_ROOT, "..");
const APPS = [
  {
    app: "midnight-code-hunt",
    tokens: () => read(join(REPO, "midnight-code-hunt", "src", "styles", "theme.css")),
    field: "--color-night",
  },
  {
    app: "dead-circuit-check",
    tokens: () => themeBlock(read(join(REPO, "dead-circuit-check", "src", "styles", "theme.css"))),
    field: "--color-bg",
  },
] as const;

const icon = (app: string) => iconElements(read(join(REPO, app, "public", "icon.svg")));

describe("MU-D10: the page icon of both apps", () => {
  for (const { app, tokens, field } of APPS) {
    describe(app, () => {
      const els = icon(app);
      const shapes = els.filter((e) => e.tag !== "svg");

      it("holds one rect and one path and no text element", () => {
        expect(els[0]?.tag).toBe("svg");
        expect(shapes.map((e) => e.tag)).toEqual(["rect", "path"]);
        expect(els.some((e) => e.tag === "text")).toBe(false);
      });

      it("uses whole-number coordinates only", () => {
        expect(nonWholeNumbers(els)).toEqual([]);
      });

      it("draws no bar narrower than 2 units", () => {
        const svg = els[0]!.attrs;
        const size = Number(svg.viewBox!.split(/\s+/)[2]);
        expect(svg.viewBox).toBe(`0 0 ${size} ${size}`);
        const grid = filledCells(pathPoints(shapes[1]!.attrs.d!), size);
        expect(grid.some((line) => line.some(Boolean))).toBe(true);
        expect(thinRuns(grid, 2)).toEqual([]);
      });

      it("fills the field and the mark with the app's tokens", () => {
        const css = tokens();
        expect(shapes[0]!.attrs.fill).toBe(tokenValue(css, field));
        expect(shapes[1]!.attrs.fill).toBe(tokenValue(css, "--color-live"));
      });
    });
  }

  // Requirement change of Dec 2026 (conflict table in .kiro/specs/master-polish): each app has its own
  // mark, so the two apps can be told apart in the browser bar. The other checks above still hold for both.
  it("draws a different mark in each file", () => {
    const d = APPS.map(({ app }) => icon(app).find((e) => e.tag === "path")?.attrs.d);
    expect(d[0]).toBeDefined();
    expect(d[1]).toBeDefined();
    expect(d[1]).not.toBe(d[0]);
  });

  it("names a one-unit bar (planted case)", () => {
    const grid = filledCells(pathPoints("M4 2H5V14H4Z"), 16);
    expect(thinRuns(grid, 2).length).toBeGreaterThan(0);
  });

  it("names a half-unit coordinate (planted case)", () => {
    expect(nonWholeNumbers(iconElements('<svg><path d="M4.5 2H12V14H4Z"/></svg>'))).toEqual(["path d: 4.5"]);
  });
});
