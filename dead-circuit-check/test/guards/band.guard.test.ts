import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RUNG_CSS, SCROLLBAR_PX, WIDTHS, contentWidthOf, rowRungWidth, rowWidthRule } from "../support/placement";
import { renderLiveScreen, shippedCount } from "../support/liveScreens";

// Guard G12. Validates: Requirement 6.3
// The stylesheet and the class contract give the band a content box of at least min(78rem, 100vw - 2rem)
// at the widths of Requirement 6, checked with a classic scrollbar of 17 px.
// Planted case: a band with max-w-3xl.

vi.mock("../../src/config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

afterEach(cleanup);

/** For each width: the band's content width must hold the rung's Row_Layout width. Names the width that fails. */
export function bandProblems(band: Element): string[] {
  const problems: string[] = [];
  for (const w of WIDTHS) {
    const have = contentWidthOf(band, w, SCROLLBAR_PX);
    const need = rowRungWidth(w);
    if (have < need) problems.push(`at ${w}px the band holds ${have}px but the rung needs ${need}px`);
  }
  return problems;
}

describe("G12 band width", () => {
  it("rung.css sets the Row_Layout width to min(78rem, 100vw - 2rem)", () => {
    expect(rowWidthRule(RUNG_CSS)).toEqual({ capRem: 78, marginRem: 2 });
  });

  it("holds the rung at every width of Requirement 6 on each shipped Calculator", () => {
    for (let i = 0; i < shippedCount(); i++) {
      const band = renderLiveScreen(i).querySelector('[data-band="rung"]');
      expect(band, `Calculator ${i}`).not.toBeNull();
      const problems = bandProblems(band as Element);
      expect(problems, problems.join("; ")).toEqual([]);
    }
  });

  it("names a planted band with max-w-3xl (planted case)", () => {
    const root = document.createElement("div");
    root.innerHTML = '<main class="flex w-full flex-1 flex-col"><div data-band="rung" class="w-full max-w-3xl"></div></main>';
    const problems = bandProblems(root.querySelector("[data-band]") as Element);
    expect(problems.length).toBeGreaterThan(0);
    expect(problems.join(" ")).toContain("at 1920px");
    expect(problems.join(" ")).not.toContain("at 320px");
  });

  it("names a band with inline padding", () => {
    const root = document.createElement("div");
    root.innerHTML = '<main class="flex w-full flex-1 flex-col"><div data-band="rung" class="w-full px-4"></div></main>';
    expect(bandProblems(root.querySelector("[data-band]") as Element).length).toBeGreaterThan(0);
  });
});
