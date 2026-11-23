// Property P15: each Check_Contact pick is the Check_Value formatted as the result list formats it, in every
// state including "No power", and "--" when there is no result.
// Validates: Requirement 1.5
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { UNITS } from "../copy/strings";
import { NUM_RUNS, inputArb } from "../../test/support/rungArbitraries";
import type { DiagramKind } from "./diagramModel";
import { formatWithUnit } from "./format";
import { buildRungModel } from "./rungModel";

/** Each Check's value name and unit, written separately from the model. */
const EXPECTED: Record<DiagramKind, ReadonlyArray<readonly [string, string]>> = {
  box: [["needed", UNITS.boxVolume]],
  conduit: [["totalArea", UNITS.conduitArea]],
  motor: [
    ["minAmpacity", UNITS.current],
    ["allowedBreaker", UNITS.current],
  ],
};

describe("P15 Check_Value", () => {
  it("is the formatted value in every state, and -- with no result", () => {
    fc.assert(
      fc.property(inputArb, (c) => {
        const model = buildRungModel(c);
        model.checks.forEach((check, i) => {
          if (c.result.kind !== "ok") {
            expect(check.pick).toBe("--");
            return;
          }
          const [name, unit] = EXPECTED[c.kind][i] as readonly [string, string];
          expect(check.pick).toBe(formatWithUnit(c.result.numbers[name], unit));
        });
        if (c.result.kind === "ok") {
          const meterName = { box: "needed", conduit: "totalArea", motor: "tableCurrent" }[c.kind];
          const unit = c.kind === "box" ? UNITS.boxVolume : c.kind === "conduit" ? UNITS.conduitArea : UNITS.current;
          expect(model.meter.reading).toBe(formatWithUnit(c.result.numbers[meterName], unit));
        }
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("shows the value on a No power Contact too", () => {
    fc.assert(
      fc.property(inputArb, (c) => {
        const model = buildRungModel(c);
        for (const check of model.checks.filter((k) => k.state === "unpowered")) {
          expect(check.pick).not.toBe("");
          if (c.result.kind === "ok") expect(check.pick).not.toBe("--");
        }
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
