// @vitest-environment node
import { describe, expect, it } from "vitest";
import { join } from "node:path";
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

// DU-D12. Validates: Requirements 7.1, 7.2, 9.13
// The page icon of this app: one rect and one path, whole-number coordinates only, no text element,
// every bar at least 2 units wide, fill values equal to --color-bg and --color-live of the dark
// @theme block of src/styles/theme.css (read at test time), and the <link rel="icon"> names it.

const els = iconElements(read(join(APP_ROOT, "public", "icon.svg")));
const shapes = els.filter((e) => e.tag !== "svg");

describe("DU-D12: the page icon of Dead Circuit Check", () => {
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

  it("fills the field and the mark with the dark tokens", () => {
    const dark = themeBlock(read(join(APP_ROOT, "src", "styles", "theme.css")));
    expect(shapes[0]!.attrs.fill).toBe(tokenValue(dark, "--color-bg"));
    expect(shapes[1]!.attrs.fill).toBe(tokenValue(dark, "--color-live"));
  });

  it("is the file the icon link of index.html names", () => {
    const html = read(join(APP_ROOT, "index.html"));
    const link = /<link\b[^>]*\brel="icon"[^>]*>/i.exec(html)?.[0] ?? "";
    expect(/\bhref="([^"]*)"/.exec(link)?.[1]).toBe("/icon.svg");
  });

  it("names a one-unit bar (planted case)", () => {
    const grid = filledCells(pathPoints("M4 2H5V14H4Z"), 16);
    expect(thinRuns(grid, 2).length).toBeGreaterThan(0);
  });
});
