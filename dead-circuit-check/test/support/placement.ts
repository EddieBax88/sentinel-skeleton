// Helpers for the layout and placement tests: the thresholds of rung.css, the class contract of the
// ancestors of the rung, and the arithmetic of the band width. Pure; nothing here reads a browser.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { APP_ROOT } from "./files";

export const RUNG_CSS = readFileSync(resolve(APP_ROOT, "..", "packages", "trail-rung", "src", "rung.css"), "utf8");

/** The widths of Requirement 6 criterion 5. */
export const WIDTHS: readonly number[] = [320, 390, 1000, 1104, 1180, 1280, 1920];
export const SCROLLBAR_PX = 17;
const REM = 16;

/** The min-width (rem) at which each Contact_Count turns into the Row_Layout, read from the media blocks. */
export function rungThresholds(css: string = RUNG_CSS): Map<number, number> {
  const out = new Map<number, number>();
  for (const m of css.matchAll(/@media \(min-width: (\d+(?:\.\d+)?)rem\) \{/g)) {
    let depth = 1;
    let i = (m.index as number) + m[0].length;
    const start = i;
    while (i < css.length && depth > 0) {
      if (css[i] === "{") depth++;
      else if (css[i] === "}") depth--;
      i++;
    }
    for (const c of css.slice(start, i).matchAll(/data-steps="(\d+)"/g)) out.set(Number(c[1]), Number(m[1]));
  }
  return out;
}

/** The Row_Layout width of the rung: the rem value of min(Nrem, calc(100vw - Mrem)), read from rung.css. */
export function rowWidthRule(css: string = RUNG_CSS): { capRem: number; marginRem: number } {
  const m = /width:\s*min\((\d+(?:\.\d+)?)rem,\s*calc\(100vw - (\d+(?:\.\d+)?)rem\)\)/.exec(css);
  if (!m) throw new Error("rung.css holds no Row_Layout width rule");
  return { capRem: Number(m[1]), marginRem: Number(m[2]) };
}

export type Layout = "row" | "column";

/** The layout of a rung with `count` Contacts at a viewport of `width` CSS pixels. */
export function layoutAt(count: number, width: number, thresholds: Map<number, number> = rungThresholds()): Layout {
  const t = thresholds.get(count);
  return t !== undefined && width >= t * REM ? "row" : "column";
}

/** The rung width in pixels in the Row_Layout. */
export function rowRungWidth(width: number, rule = rowWidthRule()): number {
  return Math.min(rule.capRem * REM, width - rule.marginRem * REM);
}

/** The class tokens of an element, without their variant prefixes (lg:, hover:, and so on). */
export function baseTokens(el: Element): string[] {
  return (el.getAttribute("class") ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => t.replace(/^(?:[\w-]+:)+/, ""));
}

const FORBIDDEN: Array<[string, RegExp]> = [
  ["grid", /^(?:inline-)?grid$/],
  ["grid-cols", /^grid-cols-/],
  ["flex-row", /^flex-row(?:-reverse)?$/],
  ["flex-wrap", /^flex-wrap(?:-reverse)?$/],
  ["max-w", /^max-w-/],
  ["w-<number>", /^w-(?:\d|\[)/],
  ["px", /^px-/],
  ["pl", /^pl-/],
  ["pr", /^pr-/],
  ["p", /^p-/],
  ["overflow", /^overflow-/],
  ["columns", /^columns-/],
];

/** The ancestors of `from` up to and including the first `<main>` (or the root when there is none), nearest first. */
export function ancestorsToMain(from: Element): Element[] {
  const out: Element[] = [];
  let el: Element | null = from.parentElement;
  while (el) {
    out.push(el);
    if (el.tagName.toLowerCase() === "main") break;
    el = el.parentElement;
  }
  return out;
}

/** Offences against the placement contract of design 5.3, from the rung up to <main>. Each names the element. */
export function placementProblems(rung: Element): string[] {
  const problems: string[] = [];
  for (const el of ancestorsToMain(rung)) {
    const tokens = baseTokens(el);
    const name = `<${el.tagName.toLowerCase()} class="${el.getAttribute("class") ?? ""}">`;
    for (const t of tokens) {
      for (const [what, re] of FORBIDDEN) if (re.test(t)) problems.push(`${name}: ${what} (${t})`);
    }
    if (tokens.includes("flex") && !tokens.includes("flex-col")) problems.push(`${name}: flex without flex-col`);
  }
  if (ancestorsToMain(rung).every((e) => e.tagName.toLowerCase() !== "main")) problems.push("the rung has no <main> ancestor");
  return problems;
}

const MAX_W_REM: Record<string, number> = {
  xs: 20, sm: 24, md: 28, lg: 32, xl: 36, "2xl": 42, "3xl": 48, "4xl": 56, "5xl": 64, "6xl": 72, "7xl": 80,
};

/**
 * The content width in pixels of `el` at viewport `width`, with a classic scrollbar, from the class contract:
 * each ancestor up to <main> may cap the width (max-w-*) or take padding (px-*, p-*, pl-*, pr-*).
 * An element with a class it cannot read (a max-w or w value it does not know) throws.
 */
export function contentWidthOf(el: Element, width: number, scrollbar = SCROLLBAR_PX): number {
  const chain = [el, ...ancestorsToMain(el)].reverse(); // main first, then down to el
  let w = width - scrollbar;
  for (const node of chain) {
    for (const t of baseTokens(node)) {
      const cap = /^max-w-(.+)$/.exec(t);
      if (cap) {
        const rem = MAX_W_REM[cap[1] as string];
        if (rem === undefined) throw new Error(`unknown max-w value: ${t}`);
        w = Math.min(w, rem * REM);
      }
      const pad = /^(px|p|pl|pr)-(\d+(?:\.\d+)?)$/.exec(t);
      if (pad) w -= (pad[1] === "px" || pad[1] === "p" ? 2 : 1) * Number(pad[2]) * 4;
      if (/^w-\[/.test(t) || /^w-\d/.test(t)) throw new Error(`fixed width: ${t}`);
    }
  }
  return w;
}
