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
const MEDIA = "@media (min-width: 768px)";

function rulesOutsideMedia(): string {
  const start = css.indexOf(MEDIA);
  return css.slice(0, start);
}

describe("TR-D3: layout contract", () => {
  it("keeps DOM order rail one, list, light block, rail two", () => {
    const { container } = render(createElement(RungView, propsFor(["closed", "closed"], true)));
    const root = container.querySelector(".tr-rung")!;
    const order = [...root.children].map((c) => c.className.split(" ").slice(0, 2).join(" "));
    expect(order).toEqual(["tr-rail tr-rail-one", "tr-steps", "tr-end", "tr-rail tr-rail-two"]);
  });

  it("holds the column rules by default and one min-width 768px block with the row rules", () => {
    expect(css.split(MEDIA)).toHaveLength(2);
    expect(css.match(/@media/g)).toHaveLength(1);
    const base = rulesOutsideMedia();
    expect(base).toMatch(/\.tr-rung\s*\{[^}]*flex-direction:\s*column/);
    expect(base).toMatch(/\.tr-steps\s*\{[^}]*flex-direction:\s*column/);
    const wide = css.slice(css.indexOf(MEDIA));
    expect(wide).toMatch(/\.tr-rung\s*\{[^}]*flex-direction:\s*row/);
    expect(wide).toMatch(/\.tr-steps\s*\{[^}]*flex-direction:\s*row/);
  });

  it("sets the pick at 1rem and lets long text wrap", () => {
    expect(css).toMatch(/\.tr-step > span:nth-child\(2\)\s*\{[^}]*font-size:\s*1rem/);
    expect(css).toMatch(/overflow-wrap:\s*anywhere/);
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
    const widths = [...css.matchAll(/(?:^|[;{\s])(?:min-)?width:\s*([\d.]+)(px|rem|vw)/g)];
    for (const m of widths) {
      const value = Number(m[1]);
      const px = m[2] === "px" ? value : m[2] === "rem" ? value * 16 : (value / 100) * 320;
      expect(px).toBeLessThanOrEqual(320);
    }
  });

  it("uses no animation and no transition", () => {
    expect(css).not.toMatch(/@keyframes|\banimation\b|\btransition\b/);
  });
});
