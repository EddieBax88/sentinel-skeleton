import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderLiveScreen, shippedCount } from "../support/liveScreens";
import { SCROLLBAR_PX, WIDTHS, baseTokens, contentWidthOf, placementProblems, rowRungWidth } from "../support/placement";

// Guard DU-G5 (G-J). Validates: Requirements 3.3, 3.5
// Inside the band, the slot is the next sibling of the rung in the same parent, nothing shares a line
// with the rung, and the existing placement and band contracts hold with the Strip present.
// Planted cases: markup that wraps the rung and the slot in <div class="flex">; a band with max-w-3xl.

vi.mock("../../src/config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

afterEach(cleanup);

export function stripPlacementProblems(rung: Element): string[] {
  const out: string[] = [];
  const slot = rung.nextElementSibling;
  if (!slot || !slot.classList.contains("book-map-slot")) out.push("the slot is not the next sibling of the rung");
  out.push(...placementProblems(rung));
  const band = rung.closest('[data-band="rung"]');
  if (!band) out.push("the rung is not in the band");
  else {
    for (const w of WIDTHS) {
      if (contentWidthOf(band, w, SCROLLBAR_PX) < rowRungWidth(w)) out.push(`at ${w}px the band is narrower than the rung`);
    }
    for (const t of baseTokens(band)) if (/^(?:flex|grid|flex-row)$/.test(t)) out.push(`band: ${t}`);
  }
  return out;
}

const markup = (inner: string) => {
  const root = document.createElement("div");
  root.innerHTML = `<main class="flex w-full flex-1 flex-col"><div class="live flex w-full flex-col"><section class="flex w-full flex-col gap-2 pb-4">${inner}</section></div></main>`;
  return root.querySelector(".tr-rung") as Element;
};

describe("DU-G5: the Strip is stacked below the rung inside the band", () => {
  it("holds on the Live screen of each shipped Calculator", () => {
    for (let i = 0; i < shippedCount(); i++) {
      const rung = renderLiveScreen(i).querySelector(".tr-rung") as Element;
      expect(stripPlacementProblems(rung), `Calculator ${i}`).toEqual([]);
    }
  });

  it("names a planted flex row around the rung and the slot (planted case)", () => {
    const rung = markup('<div data-band="rung" class="w-full"><div class="flex"><div class="tr-rung"></div><div class="book-map-slot"></div></div></div>');
    expect(stripPlacementProblems(rung).join(" ")).toContain("flex without flex-col");
  });

  it("names a planted band with max-w-3xl (planted case)", () => {
    const rung = markup('<div data-band="rung" class="w-full max-w-3xl"><div class="tr-rung"></div><div class="book-map-slot"></div></div>');
    expect(stripPlacementProblems(rung).join(" ")).toContain("narrower than the rung");
  });
});
