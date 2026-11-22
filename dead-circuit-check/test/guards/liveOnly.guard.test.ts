// @vitest-environment node
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { boxFillData } from "../../src/data/boxFill.data";
import { conduitFillData } from "../../src/data/conduitFill.data";
import { motorData } from "../../src/data/motor.data";
import { stepPresets } from "../../src/logic/presets";
import { presetItems } from "../../src/ui/LiveCalculator";
import { APP_ROOT, read } from "../support/files";

// Guard G11. Validates: Requirement 5.2
// Step_By_Step offers no Preset whose Data_Set entry has liveOnly: true.
// Planted case: a copy of App.tsx that skips the filter offers the fixture Live-only Preset.

type Offered = { id: string; fields: unknown; liveOnly?: boolean };

/** What App.tsx hands to the Preset choice of the step mode, built from its source text. */
function offeredBy(appSource: string, items: Offered[]): string[] {
  const filtered = appSource.includes("stepPresets(choices)");
  const usable = filtered
    ? stepPresets(items as never)
    : items.filter((c) => c.fields !== null && c.fields !== undefined);
  return usable.map((c) => c.id);
}

const shippedData = [boxFillData, conduitFillData, motorData];
const appSource = read(join(APP_ROOT, "src", "App.tsx"));

describe("G11 Live-only Presets stay out of Step_By_Step", () => {
  it("App.tsx offers the step Presets through stepPresets", () => {
    expect(appSource).toContain("stepPresets(choices)");
  });

  it("offers no Preset whose Data_Set entry has liveOnly: true", () => {
    for (const ds of shippedData) {
      const items = presetItems(ds);
      const liveOnlyIds = Object.entries(ds.presets as Record<string, { liveOnly?: boolean }>)
        .filter(([, p]) => p.liveOnly === true)
        .map(([id]) => id);
      const offered = offeredBy(appSource, items);
      for (const id of liveOnlyIds) expect(offered).not.toContain(id);
      expect(offered.length).toBeGreaterThan(0);
    }
    expect(shippedData.some((ds) => Object.values(ds.presets).some((p) => (p as { liveOnly?: boolean }).liveOnly))).toBe(true);
  });

  it("a copy of App.tsx that skips the filter offers the Live-only Preset (planted case)", () => {
    const planted = appSource.replace("stepPresets(choices)", "choices.filter((c) => c.fields !== null && c.fields !== undefined)");
    expect(planted).not.toBe(appSource);
    const items: Offered[] = [
      { id: "plain", fields: { a: 1 } },
      { id: "only-live", fields: { a: 2 }, liveOnly: true },
    ];
    expect(offeredBy(appSource, items)).toEqual(["plain"]);
    expect(offeredBy(planted, items)).toEqual(["plain", "only-live"]);
  });
});
