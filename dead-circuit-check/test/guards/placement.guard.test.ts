import { cleanup } from "@testing-library/react";
import { createElement as h, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { placementProblems } from "../support/placement";
import { renderLiveScreen, shippedCount } from "../support/liveScreens";
import { walkToEnd } from "../support/stepWalk";
import { shippedEntries } from "../../src/App";
import { createCalcRegistry } from "../../src/logic/registry";

// Guard G06. Validates: Requirements 6.2, 12.4
// The placement contract of design section 5.3, from the .tr-rung up to <main>: no grid, no flex-row,
// no width cap, no padding, no overflow class, and every flex also flex-col.
// Planted case: markup that wraps the rung in <div class="flex">.

vi.mock("../../src/config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

afterEach(cleanup);

function markup(inner: string): HTMLElement {
  const root = document.createElement("div");
  root.innerHTML = `<main class="flex w-full flex-1 flex-col"><div class="live flex w-full flex-col">${inner}</div></main>`;
  return root;
}

describe("G06 rung placement", () => {
  it("holds on the Live screen of each shipped Calculator", () => {
    expect(shippedCount()).toBeGreaterThan(0);
    for (let i = 0; i < shippedCount(); i++) {
      const rung = renderLiveScreen(i).querySelector(".tr-rung");
      expect(rung, `Calculator ${i}`).not.toBeNull();
      const problems = placementProblems(rung as Element);
      expect(problems, problems.join("; ")).toEqual([]);
    }
  });

  it("holds on the end screen of each shipped Calculator", () => {
    const entries = shippedEntries();
    const registry = createCalcRegistry(entries);
    const inMain = ({ children }: { children: ReactNode }) => h("main", { className: "flex w-full flex-1 flex-col" }, children);
    for (const e of entries) {
      walkToEnd(registry, e.dataSet.calcId, () => {}, inMain);
      const rung = document.querySelector(".tr-rung");
      expect(rung, e.dataSet.calcLabel).not.toBeNull();
      const problems = placementProblems(rung as Element);
      expect(problems, problems.join("; ")).toEqual([]);
      cleanup();
    }
  });

  it("names a planted wrapper <div class=flex> around the rung (planted case)", () => {
    const rung = markup('<div class="flex"><div class="tr-rung"></div></div>').querySelector(".tr-rung") as Element;
    expect(placementProblems(rung)).toEqual(['<div class="flex">: flex without flex-col']);
  });

  it("names a grid, a width cap, padding, an overflow class, and a flex row", () => {
    const cases: Array<[string, string]> = [
      ["grid grid-cols-2", "grid"],
      ["max-w-3xl", "max-w"],
      ["px-4", "px"],
      ["overflow-hidden", "overflow"],
      ["flex flex-col flex-row", "flex-row"],
      ["lg:grid-cols-2", "grid-cols"],
    ];
    for (const [cls, what] of cases) {
      const rung = markup(`<div class="${cls}"><div class="tr-rung"></div></div>`).querySelector(".tr-rung") as Element;
      expect(placementProblems(rung).join(" "), cls).toContain(what);
    }
  });

  it("accepts the band and the Trail_Panel classes of the design", () => {
    const rung = markup('<section class="flex w-full flex-col gap-3 pb-4"><div data-band="rung" class="w-full"><div class="tr-rung"></div></div></section>').querySelector(".tr-rung") as Element;
    expect(placementProblems(rung)).toEqual([]);
  });
});
