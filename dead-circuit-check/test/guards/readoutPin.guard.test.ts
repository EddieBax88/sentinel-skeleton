import { cleanup } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { APP_ROOT } from "../support/files";
import { renderLiveScreen, shippedCount } from "../support/liveScreens";
import { baseTokens } from "../support/placement";

// Guard G07. Validates: Requirements 3.2, 3.3, 3.4
// The Readout bar has sticky and top-0; no ancestor up to <html> has an overflow class or style other than
// visible; index.css holds the scroll-margin-top rule for focusable elements under .live with a value of at
// least the tallest Readout (66 px); the Rung_Band sits below the bar.
// Planted case: the Shell root given overflow-hidden again.

vi.mock("../../src/config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

afterEach(cleanup);

const TALLEST_READOUT_PX = 66;
const REM = 16;

/** Offences for a rendered Live screen: the bar, its ancestors, and the band order. */
export function pinProblems(root: ParentNode): string[] {
  const problems: string[] = [];
  const bar = root.querySelector("[data-readout-bar]");
  if (!bar) return ["no [data-readout-bar]"];
  const tokens = baseTokens(bar);
  for (const need of ["sticky", "top-0"]) if (!tokens.includes(need)) problems.push(`the bar lacks ${need}`);
  for (let el: Element | null = bar.parentElement; el; el = el.parentElement) {
    const name = `<${el.tagName.toLowerCase()} class="${el.getAttribute("class") ?? ""}">`;
    for (const t of baseTokens(el)) if (/^overflow-/.test(t) && t !== "overflow-visible") problems.push(`${name}: ${t}`);
    const style = (el as HTMLElement).style;
    for (const v of [style?.overflow, style?.overflowX, style?.overflowY]) {
      if (v && v !== "visible") problems.push(`${name}: inline overflow ${v}`);
    }
  }
  const band = root.querySelector('[data-band="rung"]');
  if (!band) problems.push("no rung band");
  else if (!(bar.compareDocumentPosition(band) & Node.DOCUMENT_POSITION_FOLLOWING)) problems.push("the band is not below the bar");
  return problems;
}

const css = readFileSync(join(APP_ROOT, "src", "styles", "index.css"), "utf8");

describe("G07 Readout pin", () => {
  it("holds on the Live screen of each shipped Calculator", () => {
    for (let i = 0; i < shippedCount(); i++) {
      const problems = pinProblems(renderLiveScreen(i));
      expect(problems, problems.join("; ")).toEqual([]);
    }
  });

  it("index.css keeps a scroll margin for focusable elements under .live of at least the tallest Readout", () => {
    const rule = /\.live\s*:is\(([^)]*)\)\s*\{([^}]*)\}/.exec(css);
    expect(rule).not.toBeNull();
    for (const sel of ["a[href]", "button", "input", "select", "textarea", "[tabindex]"]) expect(rule?.[1]).toContain(sel);
    expect(rule?.[2]).toMatch(/scroll-margin-top:\s*var\(--readout-offset\)/);
    const offset = /--readout-offset:\s*([\d.]+)rem/.exec(css);
    expect(offset).not.toBeNull();
    expect(Number(offset?.[1]) * REM).toBeGreaterThanOrEqual(TALLEST_READOUT_PX);
  });

  it("html holds no overflow rule", () => {
    const html = /(?:^|\n)html\s*\{([^}]*)\}/.exec(css);
    expect(html?.[1] ?? "").not.toMatch(/overflow/);
  });

  it("names the Shell root given overflow-hidden again (planted case)", () => {
    const root = document.createElement("div");
    root.innerHTML =
      '<div class="relative isolate flex min-h-screen flex-col overflow-hidden"><main><div class="live"><div class="sticky top-0" data-readout-bar></div><div data-band="rung"></div></div></main></div>';
    expect(pinProblems(root)).toEqual(['<div class="relative isolate flex min-h-screen flex-col overflow-hidden">: overflow-hidden']);
  });

  it("names a missing sticky, an inline overflow, and a band above the bar", () => {
    const root = document.createElement("div");
    root.innerHTML = '<div style="overflow: auto"><div data-band="rung"></div><div class="top-0" data-readout-bar></div></div>';
    const problems = pinProblems(root);
    expect(problems.join("; ")).toContain("the bar lacks sticky");
    expect(problems.join("; ")).toContain("inline overflow auto");
    expect(problems.join("; ")).toContain("the band is not below the bar");
  });
});
