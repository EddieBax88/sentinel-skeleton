// Uses fictional fixtures only. Not real NEC content.
import { describe, expect, it } from "vitest";
import { guidedKeywordSectionWhyDrill } from "../../test/fixtures/guidedDrills";
import { openGuidedToc, renderApp } from "../../test/support/appHarness";

// Guard MU-G6 (G-H). Validates: Requirements 1.14, 3.9, 3.11
// Under .bm-strip: no role, aria-live, aria-atomic, tabindex, heading, button, link, or input.
// Planted cases: markup with aria-live on the Strip; with tabindex="0"; with an <h2>.

/** Offences at or under the strip element; each names what it found. */
export function stripRegionProblems(strip: Element): string[] {
  const out: string[] = [];
  for (const el of [strip, ...strip.querySelectorAll("*")]) {
    const tag = el.tagName.toLowerCase();
    for (const a of ["role", "aria-live", "aria-atomic", "tabindex"]) if (el.hasAttribute(a)) out.push(`${tag}: ${a}`);
    if (/^(?:h[1-6]|button|a|input|select|textarea)$/.test(tag)) out.push(`${tag}: element`);
  }
  return out;
}

const planted = (html: string) => {
  const d = document.createElement("div");
  d.innerHTML = html;
  return d.firstElementChild!;
};

describe("MU-G6: the Strip holds no live region, focus stop, heading, or control", () => {
  it("holds none on the Guided screen", async () => {
    const { user } = renderApp({ drills: [guidedKeywordSectionWhyDrill] });
    await openGuidedToc(user);
    expect(stripRegionProblems(document.querySelector(".bm-strip")!)).toEqual([]);
  });

  it("names planted markup (planted cases)", () => {
    expect(stripRegionProblems(planted('<div class="bm-strip" aria-live="polite"></div>'))).toEqual(["div: aria-live"]);
    expect(stripRegionProblems(planted('<div class="bm-strip"><span tabindex="0"></span></div>'))).toEqual(["span: tabindex"]);
    expect(stripRegionProblems(planted('<div class="bm-strip"><h2>x</h2></div>'))).toEqual(["h2: element"]);
  });
});
