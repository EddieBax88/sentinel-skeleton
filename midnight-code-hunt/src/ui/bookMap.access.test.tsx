// Uses fictional fixtures only. Not real NEC content.
import { describe, expect, it } from "vitest";
import { guidedKeywordSectionWhyDrill } from "../../test/fixtures/guidedDrills";
import { openGuidedToc, pick, renderApp } from "../../test/support/appHarness";

// MU-D6. Validates: Requirements 3.8, 3.9, 3.10, 3.11, 9.9
// The Strip adds no focus stop, no live region, and nothing read twice.

const FOCUSABLE = "a[href], button, input, select, textarea, [tabindex]:not([tabindex='-1'])";

describe("MU-D6: access on the Guided screen", () => {
  it("adds no focus stop, no live region, and no heading, and hides the book", async () => {
    const { user } = renderApp({ drills: [guidedKeywordSectionWhyDrill] });
    await openGuidedToc(user);
    await pick(user, "Keyword", "Fictional gadgets");
    const strip = document.querySelector(".bm-strip")!;
    const all = [...document.querySelectorAll<HTMLElement>(FOCUSABLE)];
    expect(all.filter((el) => strip.contains(el))).toEqual([]);
    // The focus stops are those of the page without the Strip, in DOM order.
    const slot = document.querySelector(".book-map-slot")!;
    const parent = slot.parentElement!;
    const next = slot.nextSibling;
    parent.removeChild(slot);
    const without = [...document.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const liveWithout = document.querySelectorAll("[aria-live], [role='status']").length;
    parent.insertBefore(slot, next);
    expect(all).toEqual(without);
    expect(document.querySelectorAll("[aria-live], [role='status']").length).toBe(liveWithout);
    expect(strip.querySelector(".bm-book")!.getAttribute("aria-hidden")).toBe("true");
    expect(strip.querySelectorAll("h1, h2, h3, h4, h5, h6")).toHaveLength(0);
    expect(document.querySelectorAll("h1")).toHaveLength(1);
    expect(document.documentElement.getAttribute("lang") ?? "en").toBe("en");
  });

  it("reads each contact's label, pick, and state once, in the rung list", async () => {
    const { user } = renderApp({ drills: [guidedKeywordSectionWhyDrill] });
    await openGuidedToc(user);
    await pick(user, "Keyword", "Fictional gadgets");
    const strip = document.querySelector(".bm-strip")!;
    for (const li of document.querySelectorAll("ol[data-rung] > li.tr-step")) {
      const label = li.firstElementChild!.textContent!;
      const lists = [...document.querySelectorAll("ol")].filter((ol) => ol.textContent!.includes(label));
      expect(lists).toHaveLength(1);
    }
    // Outside the hidden book, the Strip reads only its head row.
    const readable = [...strip.childNodes].filter((n) => !(n instanceof HTMLElement && n.getAttribute("aria-hidden") === "true"));
    expect(readable.map((n) => n.textContent).join("")).toBe(strip.querySelector(".bm-head")!.textContent);
  });
});
