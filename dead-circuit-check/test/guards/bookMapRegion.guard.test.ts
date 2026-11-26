import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderLiveScreen, shippedCount } from "../support/liveScreens";

// Guard DU-G3 (G-H). Validates: Requirements 1.14, 3.9
// Under .bm-strip of the Live screen of each shipped Calculator: no role, aria-live, aria-atomic,
// tabindex, heading, button, link, or input.
// Planted cases: markup with aria-live on the Strip; with tabindex="0"; with an <h2>.

vi.mock("../../src/config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

afterEach(cleanup);

export function stripRegionProblems(strip: Element): string[] {
  const out: string[] = [];
  for (const el of [strip, ...Array.from(strip.querySelectorAll("*"))]) {
    const tag = el.tagName.toLowerCase();
    for (const a of ["role", "aria-live", "aria-atomic", "tabindex"]) if (el.hasAttribute(a)) out.push(`${tag}: ${a}`);
    if (/^(?:h[1-6]|button|a|input|select|textarea)$/.test(tag)) out.push(`${tag}: element`);
  }
  return out;
}

const planted = (html: string) => {
  const d = document.createElement("div");
  d.innerHTML = html;
  return d.firstElementChild as Element;
};

describe("DU-G3: the Strip holds no live region, focus stop, heading, or control", () => {
  it("holds none on the Live screen of each shipped Calculator", () => {
    expect(shippedCount()).toBeGreaterThan(0);
    for (let i = 0; i < shippedCount(); i++) {
      const strip = renderLiveScreen(i).querySelector(".bm-strip");
      expect(strip, `Calculator ${i}`).not.toBeNull();
      expect(stripRegionProblems(strip as Element)).toEqual([]);
    }
  });

  it("names planted markup (planted cases)", () => {
    expect(stripRegionProblems(planted('<div class="bm-strip" aria-live="polite"></div>'))).toEqual(["div: aria-live"]);
    expect(stripRegionProblems(planted('<div class="bm-strip"><span tabindex="0"></span></div>'))).toEqual(["span: tabindex"]);
    expect(stripRegionProblems(planted('<div class="bm-strip"><h2>x</h2></div>'))).toEqual(["h2: element"]);
  });
});
