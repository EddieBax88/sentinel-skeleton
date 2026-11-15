// Property test: Live size marks equal the calculator's candidate statuses.
// Feature: dead-circuit-check, Property 22: Live calculator marks every fitting size
// **Validates: Requirements 23.7, 23.9**

import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import {
  boxFillArbitraries,
  conduitArbitraries,
  motorArbitraries,
  fixtures,
} from "../../test/support/arbitraries";
import { buildBoxFill } from "./calc/boxFill";
import { buildConduitFill } from "./calc/conduitFill";
import { buildMotor } from "./calc/motor";
import { sizeMarks } from "./liveView";
import { judgeSize, minimumAnswer } from "./minimumAnswer";
import type { Direction } from "./minimumAnswer";

const cases = [
  { name: "box fill", plugin: buildBoxFill(fixtures.boxFill), arbs: boxFillArbitraries() },
  { name: "conduit fill", plugin: buildConduitFill(fixtures.conduit), arbs: conduitArbitraries() },
  { name: "motor", plugin: buildMotor(fixtures.motor), arbs: motorArbitraries() },
];

describe("Property 22: Live calculator marks every fitting size", () => {
  for (const { name, plugin, arbs } of cases) {
    it(`${name}: each Live mark equals the candidate status, minimum or not`, () => {
      fc.assert(
        fc.property(fc.oneof(arbs.valid, arbs.boundary), fc.constantFrom<Direction>("min", "max"), (fields, dir) => {
          const result = plugin.calculate(fields);
          const marks = sizeMarks(result);
          if (result.kind !== "ok") {
            expect(marks).toEqual({});
            return;
          }
          expect(Object.keys(marks).sort()).toEqual(Object.keys(result.candidates).sort());
          for (const [set, cands] of Object.entries(result.candidates)) {
            const list = marks[set] ?? [];
            expect(list.length).toBe(cands.length);
            const best = minimumAnswer(cands, dir);
            cands.forEach((c, i) => {
              // Live status is the candidate status, whether or not it is the minimum.
              expect(list[i]).toEqual({ key: c.key, label: c.label, status: c.status, order: c.order });
              // The step engine judges from the same list.
              const verdict = judgeSize(cands, dir, c.key);
              if (c.status === "within") {
                expect(verdict).toBe(best !== null && best.key === c.key ? "minimum" : "fitsNotMinimum");
              } else {
                expect(verdict).toBe("wrong");
              }
            });
          }
        }),
        { numRuns: 100 },
      );
    });
  }
});
