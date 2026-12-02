// A property test of the run's plan: for every drill in the pack, the picks the run plans, with the wrong pick
// on purpose, end in a matched drill.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { LADDER_DRILLS } from "../src/data/ladderDrills";
import { picksAfter, planPicks, gapBefore, RUN_FIRST_PICK_MS } from "../src/logic/ghostRun";
import { DRILLS, isMatched, isRightPick, rightPicks } from "../src/logic/pack";

const anyDrill = fc.constantFrom(...DRILLS);

describe("the picks the run plans", () => {
  it("covers every drill of the data file", () => {
    expect(DRILLS.map((d) => d.def.id)).toEqual(LADDER_DRILLS.map((d) => d.def.id));
  });

  it("end in a matched drill for every drill, with the wrong pick on purpose", () => {
    fc.assert(
      fc.property(anyDrill, (drill) => {
        const plan = planPicks(drill);
        expect(plan.filter((p) => !p.right)).toHaveLength(1);
        expect(isMatched(drill, picksAfter(drill, plan))).toBe(true);
        expect(picksAfter(drill, plan)).toEqual(rightPicks(drill));
      }),
    );
  });

  it("make the wrong pick at the second contact: it is wrong there, and the right pick follows it", () => {
    fc.assert(
      fc.property(anyDrill, (drill) => {
        const plan = planPicks(drill);
        const at = plan.findIndex((p) => !p.right);
        expect(at).toBe(1);
        expect(isRightPick(drill, [rightPicks(drill)[0]!], plan[at]!.value)).toBe(false);
        expect(plan[at + 1]!.value).toBe(rightPicks(drill)[1]);
      }),
    );
  });

  it("never hold a pick back for less than the first pick wait, and a gap is positive", () => {
    fc.assert(
      fc.property(anyDrill, (drill) => {
        const plan = planPicks(drill);
        expect(gapBefore(plan, 0)).toBe(RUN_FIRST_PICK_MS);
        for (let i = 1; i < plan.length; i += 1) expect(gapBefore(plan, i)).toBeGreaterThan(800);
      }),
    );
  });
});
