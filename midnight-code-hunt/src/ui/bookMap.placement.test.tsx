// Uses fictional fixtures only. Not real NEC content.
import { describe, expect, it } from "vitest";
import { guidedKeywordSectionWhyDrill } from "../../test/fixtures/guidedDrills";
import { openGuidedToc, renderApp } from "../../test/support/appHarness";

// Guard MU-G8 (G-J). Validates: Requirements 3.3, 3.5
// The slot is the next sibling of the rung in a flex-col parent; nothing shares a line with the rung.
// Planted case: markup that wraps the rung and the slot in <div class="flex">.

/** Offences of the placement of the slot next to the rung; each names the element. */
export function slotPlacementProblems(rung: Element): string[] {
  const out: string[] = [];
  const slot = rung.nextElementSibling;
  if (!slot || !slot.classList.contains("book-map-slot")) out.push("the slot is not the next sibling of the rung");
  const parent = rung.parentElement!;
  const tokens = (parent.getAttribute("class") ?? "").split(/\s+/).map((t) => t.replace(/^(?:[\w-]+:)+/, ""));
  const name = `<${parent.tagName.toLowerCase()} class="${parent.getAttribute("class") ?? ""}">`;
  if (tokens.includes("flex") && !tokens.includes("flex-col")) out.push(`${name}: flex without flex-col`);
  for (const t of tokens) if (/^(?:flex-row|grid|inline-grid|grid-cols-.*|flex-wrap)$/.test(t)) out.push(`${name}: ${t}`);
  return out;
}

describe("MU-G8: the Strip is stacked below the rung", () => {
  it("holds on the Guided screen", async () => {
    const { user } = renderApp({ drills: [guidedKeywordSectionWhyDrill] });
    await openGuidedToc(user);
    expect(slotPlacementProblems(document.querySelector(".tr-rung")!)).toEqual([]);
  });

  it("names a planted flex row (planted case)", () => {
    const d = document.createElement("div");
    d.innerHTML = '<section class="flex flex-col gap-2"><div class="flex"><div class="tr-rung"></div><div class="book-map-slot"></div></div></section>';
    expect(slotPlacementProblems(d.querySelector(".tr-rung")!)).toEqual(['<div class="flex">: flex without flex-col']);
  });
});
