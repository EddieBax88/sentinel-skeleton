// Reads the shipped drill library and changes nothing in it.
import { describe, expect, it } from "vitest";
import { DRILL_LIBRARY } from "../data/drillLibrary";
import { TRY_DRILL_ID } from "../ui/DrillPicker";
import { filterDrills } from "./filterDrills";
import { rightPicks } from "./rightPicks";
import { canCheck, treeFor } from "./stepEngine";

const entries = filterDrills(DRILL_LIBRARY, "production");

describe("rightPicks on the shipped drills", () => {
  it("lists at least one drill", () => {
    expect(entries.length).toBeGreaterThan(0);
  });

  it.each(entries.map((e) => [e.drill.def.id, e] as const))("finds a complete path for %s", (_id, entry) => {
    const found = rightPicks(entry.drill);
    expect(found).not.toBeNull();
    expect(canCheck(treeFor(entry.drill, found!.method), found!.picks)).toBe(true);
  });

  it("finds a path of more than one pick for the Try_Drill", () => {
    const entry = entries.find((e) => e.drill.def.id === TRY_DRILL_ID);
    expect(entry).toBeDefined();
    expect(rightPicks(entry!.drill)!.picks.length).toBeGreaterThan(1);
  });
});
