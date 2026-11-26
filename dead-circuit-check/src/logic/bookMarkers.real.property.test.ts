import fc from "fast-check";
import { staticFrame } from "@sentinel/trail-rung";
import { describe, expect, it } from "vitest";
import { shippedTrailCases } from "../../test/support/bookMapLists";
import { resultArb } from "../../test/support/rungArbitraries";
import { bookMarkers } from "./bookMarkers";
import { buildRungModel } from "./rungModel";
import { rowLabel, rowsFor } from "./trailSets";

// DL-P5. Validates: Requirements 2.9, 8.8
// Every shipped Data_Set and Method (read at run time) and any check statuses, including no result.

const cases = shippedTrailCases();

describe("DL-P5: the real Live models", () => {
  it("has shipped cases to check", () => {
    expect(cases.length).toBeGreaterThan(0);
  });

  it("gives the trail rows of the Method in number, order, label, and value", () => {
    const arb = fc.integer({ min: 0, max: cases.length - 1 }).chain((i) => fc.tuple(fc.constant(i), resultArb(cases[i]!.kind)));
    fc.assert(
      fc.property(arb, fc.boolean(), ([i, result], powered) => {
        const c = cases[i]!;
        const rows = rowsFor(c.dataSet.trails, c.method);
        const model = buildRungModel({ kind: c.kind, rows, result });
        const markers = bookMarkers(model.contacts, staticFrame(model.sweepInput, powered));
        expect(markers.map((m) => [m.label, m.value])).toEqual(rows.map((r) => [rowLabel(r), r.answer]));
      }),
      { numRuns: 200 },
    );
  });
});
