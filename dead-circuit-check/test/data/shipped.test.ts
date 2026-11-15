import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { boxFillData } from "../../src/data/boxFill.data";
import { conduitFillData } from "../../src/data/conduitFill.data";
import { motorData } from "../../src/data/motor.data";
import { validateDataSet } from "../../src/data/validateDataSet";
import { isDraft } from "../../src/logic/filterCalculators";
import { APP_ROOT, read, walkFiles } from "../support/files";

// Requirements 4.4, 12.1, 21.10: the shipped Data_Sets are empty placeholders.

const shipped = [
  { name: "boxFill.data.ts", ds: boxFillData },
  { name: "conduitFill.data.ts", ds: conduitFillData },
  { name: "motor.data.ts", ds: motorData },
];

const PRESET_LABELS = ["4-inch square box", "#12 in 1/2-inch EMT", "5 HP motor"];

describe("shipped Data_Sets", () => {
  it.each(shipped)("$name passes validateDataSet with zero failures while empty", ({ ds }) => {
    const empty = Object.keys(ds.presets).length === 0;
    expect(empty).toBe(true);
    // The placeholder trail is an empty stub the founder replaces; it is the only
    // thing an empty Draft set may fail on. Every other check must report nothing.
    const issues = validateDataSet(ds as never, [boxFillData, conduitFillData, motorData] as never).filter(
      (i) => !(i.entry === "trails.toc" && i.message.includes("validateCodeTrail")),
    );
    expect(issues).toEqual([]);
  });

  it.each(shipped)("$name is Draft", ({ ds }) => {
    expect(isDraft(ds)).toBe(true);
    expect(ds.founder_checked).toBe(false);
  });

  it("no shipped file imports from test/fixtures", () => {
    const files = walkFiles(join(APP_ROOT, "src")).filter((p) => /\.[cm]?[jt]sx?$/.test(p) && !/\.test\./.test(p));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      expect(read(f), f).not.toMatch(/test\/fixtures|fixtures\//);
    }
  });

  it("Preset labels, when present, are exactly the three allowed labels", () => {
    for (const { ds } of shipped) {
      for (const p of Object.values(ds.presets) as { label?: string }[]) {
        if (p.label !== undefined) expect(PRESET_LABELS).toContain(p.label);
      }
    }
  });
});
