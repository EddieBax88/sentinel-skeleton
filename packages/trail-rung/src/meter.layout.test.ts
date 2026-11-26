import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { render } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { propsFor } from "../test/support";
import { RungView } from "./RungView";

// TR-D8 (book-map spec). Validates: Requirements 6.3, 6.4, 6.7, 9.12
// The meter number is at least 1rem with no letter spacing on its first line; the rest of the meter,
// the light and meter cell, and the meter markup stay as they were.

const css = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "rung.css"), "utf8");

/** The bodies of every rule whose selector list holds `selector` exactly. */
function bodies(selector: string): string[] {
  const out: string[] = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (m[1]!.split(",").map((s) => s.trim().replace(/\s+/g, " ")).includes(selector)) out.push(m[2]!);
  }
  return out;
}

const rem = (v: string) => (v.endsWith("rem") ? Number(v.slice(0, -3)) : v.endsWith("px") ? Number(v.slice(0, -2)) / 16 : Number.NaN);

describe("TR-D8: the meter reading", () => {
  it("sets the first line at 1rem or more, with no letter spacing, in the number font", () => {
    const [first] = bodies(".tr-meter::first-line");
    expect(first).toBeDefined();
    const size = /font-size:\s*([\d.]+(?:rem|px))/.exec(first!)![1]!;
    expect(rem(size)).toBeGreaterThanOrEqual(1);
    expect(first).toMatch(/letter-spacing:\s*0;/);
    expect(first).toMatch(/font-family:\s*var\(--rung-font-number\)/);
  });

  it("keeps the rest of the meter: spacing, wrapping, padding, and border", () => {
    const [meter] = bodies(".tr-meter");
    expect(meter).toMatch(/letter-spacing:\s*0\.05em/);
    expect(meter).toMatch(/overflow-wrap:\s*break-word/);
    expect(meter).toMatch(/padding:\s*0\.25rem 0\.5rem/);
    expect(meter).toMatch(/border:\s*1px solid var\(--rung-hairline\)/);
  });

  it("keeps the light and meter cell at 12rem in every row-layout block", () => {
    const rows = [...css.matchAll(/\.tr-end\s*\{[^}]*flex:\s*0 0 12rem/g)];
    expect(rows.length).toBe([...css.matchAll(/@media \(min-width: \d+rem\)/g)].length);
  });

  it("keeps the meter markup: the reading, a space, a line break, and the word", () => {
    const { container } = render(createElement(RungView, propsFor(["closed"], true)));
    const meter = container.querySelector(".tr-meter")!;
    expect([...meter.childNodes].map((n) => n.nodeName)).toEqual(["#text", "#text", "BR", "#text"]);
  });
});
