import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BookMap } from "./BookMap";
import type { BookMarker } from "./types";

const dir = path.dirname(fileURLToPath(import.meta.url));
const css = readFileSync(path.join(dir, "book-map.css"), "utf8");
const view = readFileSync(path.join(dir, "BookMap.tsx"), "utf8");
const index = readFileSync(path.join(dir, "index.ts"), "utf8");
const types = readFileSync(path.join(dir, "types.ts"), "utf8");

const markers: BookMarker[] = [
  { key: "a", label: "Label A", value: "Value a", lit: true },
  { key: "b", label: "Label B", value: "Value b", lit: false },
  { key: "c", label: "Label C", lit: false },
];

/** The body of the first rule whose selector is exactly `selector`. */
function rule(selector: string): string {
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (m[1]!.trim() === selector) return m[2]!;
  }
  throw new Error(`no rule ${selector}`);
}

const px = (v: string): number => (v.endsWith("rem") ? Number(v.slice(0, -3)) * 16 : Number(v.replace("px", "")));

describe("BM-D1: the strip", () => {
  it("draws the head row with the label and the sentence, above the book", () => {
    const { container } = render(<BookMap label="Picture label" note="Picture note." markers={markers} />);
    const strip = container.querySelector(".bm-strip")!;
    expect([...strip.children].map((c) => c.className)).toEqual(["bm-head", "bm-book"]);
    const head = strip.querySelector(".bm-head")!;
    expect(head.tagName).toBe("P");
    expect([...head.children].map((c) => [c.className, c.textContent])).toEqual([
      ["bm-label", "Picture label"],
      ["bm-note", "Picture note."],
    ]);
  });

  it("draws one marker for each entry, in order, and no value span when there is no value", () => {
    const { container } = render(<BookMap label="L" note="N." markers={markers} />);
    const items = [...container.querySelectorAll(".bm-marker")];
    expect(items.map((m) => m.querySelector(".bm-marker-label")!.textContent)).toEqual(["Label A", "Label B", "Label C"]);
    expect(items.map((m) => m.getAttribute("data-lit"))).toEqual(["true", "false", "false"]);
    expect(items.map((m) => m.querySelector(".bm-marker-value")?.textContent ?? null)).toEqual(["Value a", "Value b", null]);
  });

  it("draws a lit marker with another shape, stroke, and weight than an unlit one", () => {
    const { container } = render(<BookMap label="L" note="N." markers={markers} />);
    const pieces = [...container.querySelectorAll(".bm-ribbon")].map((s) => [
      s.firstElementChild!.tagName.toLowerCase(),
      s.firstElementChild!.getAttribute("data-piece"),
    ]);
    expect(pieces).toEqual([
      ["path", "ribbon"],
      ["rect", "outline"],
      ["rect", "outline"],
    ]);
    expect(rule('.bm-ribbon[data-lit="true"]')).toMatch(/stroke-width:\s*3;/);
    expect(rule(".bm-ribbon")).toMatch(/stroke-width:\s*1\.5;/);
    expect(rule('.bm-ribbon[data-lit="true"]')).toMatch(/fill:\s*var\(--rung-live\)/);
    expect(rule('.bm-marker[data-lit="true"] .bm-marker-label')).toMatch(/font-weight:\s*700/);
  });

  it("hides the book from assistive technology and adds no focus stop, role, live region, heading, or control", () => {
    const { container } = render(<BookMap label="L" note="N." markers={markers} />);
    expect(container.querySelector(".bm-book")!.getAttribute("aria-hidden")).toBe("true");
    for (const svg of container.querySelectorAll("svg")) {
      expect(svg.getAttribute("aria-hidden")).toBe("true");
      expect(svg.getAttribute("focusable")).toBe("false");
    }
    expect(
      container.querySelectorAll("[tabindex], [role], [aria-live], [aria-atomic], h1, h2, h3, h4, h5, h6, button, a, input"),
    ).toHaveLength(0);
  });

  it("draws the book and the head row for an empty list, with no marker", () => {
    const { container } = render(<BookMap label="L" note="N." markers={[]} />);
    expect(container.querySelector(".bm-head")!.textContent).toBe("L N.");
    expect(container.querySelector(".bm-book")).not.toBeNull();
    expect(container.querySelectorAll(".bm-marker")).toHaveLength(0);
  });

  it("keeps the height contract: the fixed heights add up to 90 px, at most 96", () => {
    const head = px(/line-height:\s*([\d.]+rem)/.exec(rule(".bm-head"))![1]!);
    const book = rule(".bm-book");
    const gapTop = px(/margin-top:\s*([\d.]+rem)/.exec(book)![1]!);
    const padBlock = px(/padding:\s*([\d.]+rem)/.exec(book)![1]!);
    const border = px(/border:\s*(\d+px)/.exec(book)![1]!);
    const label = px(/line-height:\s*([\d.]+rem)/.exec(rule(".bm-marker-label"))![1]!);
    const value = px(/line-height:\s*([\d.]+rem)/.exec(rule(".bm-marker-value"))![1]!);
    expect(rule(".bm-text")).toMatch(/min-height:\s*calc\(1rem \+ 2 \* 1\.25rem\)/);
    const total = head + gapTop + 2 * border + 2 * padBlock + label + 2 * value;
    expect(total).toBe(90);
    expect(total).toBeLessThanOrEqual(96);
    expect(px(/font-size:\s*([\d.]+rem)/.exec(rule(".bm-marker-value"))![1]!)).toBe(14);
  });

  it("uses no animation, no 3D effect, breaks no word in the middle, and has one media block at 48rem", () => {
    expect(css).not.toMatch(/@keyframes|\banimation\b|\btransition\b|perspective|shadow|filter/);
    expect(css).toMatch(/overflow-wrap:\s*break-word/);
    expect(css).not.toMatch(/overflow-wrap:\s*anywhere/);
    expect([...css.matchAll(/@media\s*\(([^)]*)\)/g)].map((m) => m[1])).toEqual(["min-width: 48rem"]);
    const media = /@media \(min-width: 48rem\) \{([\s\S]*)\}\s*$/.exec(css)![1]!;
    expect(media.replace(/\s+/g, " ").trim()).toBe(".bm-book { flex-wrap: nowrap; }");
  });
});

describe("BM-D3: the public surface", () => {
  it("exports the view and the two types only", () => {
    expect(index).toContain('export { BookMap } from "./BookMap";');
    expect(index).toContain('export type { BookMapProps, BookMarker } from "./types";');
    expect([...index.matchAll(/^export /gm)]).toHaveLength(2);
  });

  it("takes label, note, and markers; a marker is key, label, value?, and lit", () => {
    const fields = (name: string) =>
      [...new RegExp(`interface ${name} \\{([\\s\\S]*?)\\n\\}`).exec(types)![1]!.matchAll(/readonly (\w+\??):/g)].map((m) => m[1]);
    expect(fields("BookMapProps")).toEqual(["label", "note", "markers"]);
    expect(fields("BookMarker")).toEqual(["key", "label", "value?", "lit"]);
  });

  it("calls no React hook and imports only react and its own types", () => {
    expect(view).not.toMatch(/\buse[A-Z]\w*\s*\(/);
    expect([...view.matchAll(/from\s+"([^"]+)"/g)].map((m) => m[1])).toEqual(["react", "./types"]);
  });
});

describe("BM-D4: tokens", () => {
  it("changes no markup when the token values change on the root", () => {
    const root = document.documentElement;
    const draw = () => render(<BookMap label="L" note="N." markers={markers} />).container.innerHTML;
    root.style.setProperty("--rung-live", "one");
    const before = draw();
    root.style.setProperty("--rung-live", "two");
    const after = draw();
    root.style.removeProperty("--rung-live");
    expect(after).toBe(before);
  });
});
