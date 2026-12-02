import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { render } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { propsFor } from "../test/support";
import { RungView } from "./RungView";

const dir = path.dirname(fileURLToPath(import.meta.url));
const css = readFileSync(path.join(dir, "rung.css"), "utf8");
const MEDIA = /@media \(min-width: (\d+)rem\)/g;

function rulesOutsideMedia(): string {
  const m = MEDIA.exec(css);
  return m === null ? css : css.slice(0, m.index);
}
MEDIA.lastIndex = 0;

describe("TR-D3: layout contract", () => {
  it("keeps DOM order rail one, list, light block, rail two", () => {
    const { container } = render(createElement(RungView, propsFor(["closed", "closed"], true)));
    const root = container.querySelector(".tr-rung")!;
    const order = [...root.children].map((c) => c.className.split(" ").slice(0, 2).join(" "));
    expect(order).toEqual(["tr-rail tr-rail-one", "tr-steps", "tr-end", "tr-rail tr-rail-two"]);
  });

  it("holds the column rules by default and the row layout starts by contact count, keyed on data-steps", () => {
    expect([...css.matchAll(MEDIA)].map((m) => m[1])).toEqual(["62", "73", "76"]);
    const base = rulesOutsideMedia();
    expect(base).toMatch(/\.tr-rung\s*\{[^}]*flex-direction:\s*column/);
    expect(base).toMatch(/\.tr-steps\s*\{[^}]*flex-direction:\s*column/);
    // The 62rem block turns rows on for zero to four contacts; the 73rem block for exactly five.
    expect(css).toMatch(/@media \(min-width: 62rem\)[\s\S]*data-steps="0"[\s\S]*data-steps="4"[\s\S]*flex-direction:\s*row/);
    expect(css).toMatch(/@media \(min-width: 73rem\)[\s\S]*data-steps="5"[\s\S]*flex-direction:\s*row/);
    // Requirement change of Dec 2026: six contacts get a row rule too, from 76rem (a Table of Contents
    // Lookup rung with a check at the end no longer stacks like a phone on a desktop). Seven or more
    // contacts still have no row rule.
    expect(css).toMatch(/@media \(min-width: 76rem\)[\s\S]*data-steps="6"[\s\S]*flex-direction:\s*row/);
    expect(css).not.toContain('data-steps="7"');
    // The view puts the contact count on the rung, so no script measures width.
    const { container } = render(createElement(RungView, propsFor(["closed", "closed", "closed"], true)));
    expect(container.querySelector(".tr-rung")!.getAttribute("data-steps")).toBe("3");
  });

  it("makes the row rung wider than the page column, with an 11rem contact and a 12rem end cell", () => {
    expect(css).toMatch(/width:\s*min\(78rem, calc\(100vw - 2rem\)\)/);
    expect(css).toMatch(/margin-inline:\s*calc\(\(100% - min\(78rem, 100vw - 2rem\)\) \/ 2\)/);
    expect(css).toMatch(/\.tr-step\s*\{[^}]*flex:\s*1 1 11rem/);
    expect(css).toMatch(/\.tr-step\s*\{[^}]*min-width:\s*11rem/);
    expect(css).toMatch(/\.tr-end\s*\{[^}]*flex:\s*0 0 12rem/);
  });

  it("sets the pick at 1rem and lets long text wrap without breaking in the middle of a word", () => {
    expect(css).toMatch(/\.tr-step > span:nth-child\(2\)\s*\{[^}]*font-size:\s*1rem/);
    expect(css).toMatch(/overflow-wrap:\s*break-word/);
    expect(css).not.toMatch(/overflow-wrap:\s*anywhere/);
    expect(css).toMatch(/\.tr-step\s*\{[^}]*min-width:\s*0/);
  });

  it("keeps the rail tags in the DOM in both layouts", () => {
    const { container } = render(createElement(RungView, propsFor(["closed"], true)));
    const tags = [...container.querySelectorAll(".tr-rail")].map((r) => r.textContent);
    expect(tags).toEqual(["Tag one", "Tag two"]);
    // The stylesheet has no display:none rule for a rail, so the tag shows at every width.
    expect(css).not.toMatch(/\.tr-rail[^{]*\{[^}]*display:\s*none/);
  });

  it("sets no fixed width wider than the viewport", () => {
    // A literal width is fine only when a min() caps it by the viewport.
    const withoutCapped = css.replace(/min\([^)]*\)/g, "");
    const widths = [...withoutCapped.matchAll(/(?:^|[;{\s])(?:min-)?width:\s*([\d.]+)(px|rem|vw)/g)];
    for (const m of widths) {
      const value = Number(m[1]);
      const px = m[2] === "px" ? value : m[2] === "rem" ? value * 16 : (value / 100) * 320;
      expect(px).toBeLessThanOrEqual(320);
    }
    expect(css).not.toMatch(/overflow-x:\s*(scroll|auto)/);
  });

  it("scopes every selector of every media block to a rung with a contact count", () => {
    // A fresh pattern with the opening brace, so no shared lastIndex and the scan starts inside the block.
    const blocks = [...css.matchAll(/@media \(min-width: (\d+)rem\) \{/g)];
    expect(blocks.map((m) => m[1])).toEqual(["62", "73", "76"]);
    let checked = 0;
    for (const m of blocks) {
      const start = m.index! + m[0].length;
      let depth = 1;
      let end = start;
      while (end < css.length && depth > 0) {
        if (css[end] === "{") depth += 1;
        else if (css[end] === "}") depth -= 1;
        end += 1;
      }
      const body = css.slice(start, end - 1);
      for (const rule of body.matchAll(/([^{}]+)\{[^{}]*\}/g)) {
        // Split on commas outside parentheses only, so :is(a, b) stays one selector.
        const selectors: string[] = [];
        let level = 0;
        let current = "";
        for (const ch of rule[1]) {
          if (ch === "(") level += 1;
          if (ch === ")") level -= 1;
          if (ch === "," && level === 0) {
            selectors.push(current);
            current = "";
          } else current += ch;
        }
        selectors.push(current);
        for (const selector of selectors.map((x) => x.trim()).filter(Boolean)) {
          expect(selector.startsWith(".tr-rung"), selector).toBe(true);
          expect(selector.includes("data-steps"), selector).toBe(true);
          checked += 1;
        }
      }
    }
    expect(checked).toBeGreaterThan(20);
  });

  it("uses no animation and no transition", () => {
    expect(css).not.toMatch(/@keyframes|\banimation\b|\btransition\b/);
  });
});
