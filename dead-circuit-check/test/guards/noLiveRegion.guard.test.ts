import { cleanup, render } from "@testing-library/react";
import { createElement as h } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { join } from "node:path";
import { okResultOf } from "../support/rungArbitraries";
import { APP_ROOT, read } from "../support/files";
import { buildRungModel } from "../../src/logic/rungModel";
import { Readout } from "../../src/ui/Readout";
import { RungPanel } from "../../src/ui/RungPanel";

// Guard G08. Validates: Requirement 3.5
// No element inside the rung, the Light, the Meter, or the Readout has a role of status, alert, or log,
// aria-live, or aria-atomic. The guard function takes the markup (an element) as its input.
// Planted case: markup with aria-live="polite" on the Readout.

afterEach(cleanup);

const LIVE_ROLES = new Set(["status", "alert", "log"]);

/** Returns a description for each element at or under `root` that is a live region. */
export function liveRegionHits(root: Element): string[] {
  const hits: string[] = [];
  for (const el of [root, ...Array.from(root.querySelectorAll("*"))]) {
    const role = el.getAttribute("role");
    const where = `${el.tagName.toLowerCase()}${el.getAttribute("data-testid") ? `[${el.getAttribute("data-testid")}]` : ""}`;
    if (role !== null && LIVE_ROLES.has(role)) hits.push(`${where}: role ${role}`);
    if (el.hasAttribute("aria-live")) hits.push(`${where}: aria-live`);
    if (el.hasAttribute("aria-atomic")) hits.push(`${where}: aria-atomic`);
  }
  return hits;
}

const rows = [{ kind: "keyword", answer: "Fixture keyword" }] as const;
const numbers = { needed: 29.25, totalArea: 0.1197, tableCurrent: 15.2, minAmpacity: 19, allowedBreaker: 40 };

describe("G08 no live region on the rung or the Readout", () => {
  it("the rung, its Light and Meter, and the Readout hold none, in every state", () => {
    for (const statuses of [["within", "within"], ["over", "within"], ["within", "over"], [null, null]] as const) {
      const result = okResultOf("motor", statuses, numbers, { overall: null, usedKeys: {} });
      const model = buildRungModel({ kind: "motor", rows: [...rows], result });
      const readoutProps = model.readout.stateWord !== undefined ? { reading: model.readout.reading, stateWord: model.readout.stateWord } : { reading: model.readout.reading };
      const { container } = render(h("div", null, h(RungPanel, { model, sweepId: null }), h(Readout, readoutProps)));
      expect(liveRegionHits(container)).toEqual([]);
      cleanup();
    }
  });

  it("the source of the Readout and the rung adapter holds no live-region attribute", () => {
    for (const f of ["Readout.tsx", "RungPanel.tsx", "RungBand.tsx"]) {
      expect(read(join(APP_ROOT, "src", "ui", f)), f).not.toMatch(/aria-live|aria-atomic|role=["']?(?:status|alert|log)/);
    }
  });

  it("names a planted Readout with aria-live (planted case)", () => {
    const { container } = render(h("div", { "data-testid": "readout", "aria-live": "polite" }, h("span", null, "15.2 A")));
    expect(liveRegionHits(container)).toEqual(["div[readout]: aria-live"]);
  });

  it("names role and aria-atomic on the Meter", () => {
    const { container } = render(h("p", { className: "tr-meter", role: "status", "aria-atomic": "true" }, "15.2 A"));
    expect(liveRegionHits(container)).toEqual(["p: role status", "p: aria-atomic"]);
  });
});
