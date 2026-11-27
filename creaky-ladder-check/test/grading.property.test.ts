import { gradeTrail, type TrailLevel, type UserPick } from "@sentinel/skeleton-core";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { LADDER_DRILLS } from "../src/data/ladderDrills";
import { contactsFor, isMatched, isRightPick, optionsAt } from "../src/logic/pack";

const LEVELS: readonly TrailLevel[] = ["index", "section", "table", "notes"];
const norm = (s: string) => s.trim().toLowerCase();

describe("grading by the core", () => {
  it("says matched only when the picks equal the leg of the drill", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: LADDER_DRILLS.length - 1 }),
        fc.array(
          fc.record({
            level: fc.constantFrom(...LEVELS),
            value: fc.oneof(
              fc.constantFrom("Inspection", "Defects and repairs", "1926.1053", "1926.1053(b)", "1926.1053(b)(15)", "1926.1053(a)(1)", "1926.1053(b)(12)", "1926.1053(b)(16)"),
              fc.string({ maxLength: 12 }),
            ),
          }),
          { maxLength: 6 },
        ),
        (n, picks) => {
          const drill = LADDER_DRILLS[n]!;
          const leg = drill.def.trails[0].legs[0]!;
          const result = gradeTrail(drill.def, picks as UserPick[]);
          const equal =
            picks.length === leg.length && leg.every((s, i) => picks[i]!.level === s.level && norm(picks[i]!.value) === norm(s.value));
          expect(result.matched).toBe(equal);
        },
      ),
      { numRuns: 300 },
    );
  });

  it("matches the exact leg of every drill", () => {
    for (const drill of LADDER_DRILLS) {
      const leg = drill.def.trails[0].legs[0]!;
      expect(gradeTrail(drill.def, [...leg]).matched).toBe(true);
    }
  });

  it("lights the pack only for the keyword and the whole leg", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: LADDER_DRILLS.length - 1 }),
        fc.array(fc.constantFrom("Ladders", "Scaffolds", "Inspection", "1926.1053", "1926.1053(b)", "1926.1053(b)(15)", "1926.1053(a)(1)", "x"), { maxLength: 6 }),
        (n, picks) => {
          const drill = LADDER_DRILLS[n]!;
          const leg = drill.def.trails[0].legs[0]!;
          const right = [drill.def.trails[0].keyword, ...leg.map((s) => s.value)];
          const equal = picks.length === right.length && picks.every((p, i) => norm(p) === norm(right[i]!));
          expect(isMatched(drill, picks)).toBe(equal);
        },
      ),
      { numRuns: 300 },
    );
  });

  it("accepts exactly one option at each contact", () => {
    for (const drill of LADDER_DRILLS) {
      const leg = drill.def.trails[0].legs[0]!;
      const right = [drill.def.trails[0].keyword, ...leg.map((s) => s.value)];
      const picks: string[] = [];
      for (let position = 0; position < 5; position++) {
        const good = optionsAt(drill, position).filter((o) => isRightPick(drill, picks, o.value));
        expect(good.map((o) => o.value)).toEqual([right[position]]);
        picks.push(right[position]!);
      }
      expect(contactsFor(picks).every((c) => c.state === "closed")).toBe(true);
    }
  });
});
