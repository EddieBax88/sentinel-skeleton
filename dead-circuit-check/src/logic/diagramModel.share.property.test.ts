// Property test for the fill share and the diagram description, using the fictional fixtures only.
// Feature: dead-circuit-check, Property 18: Fill share is capped and proportional, and the description is complete
// **Validates: Requirements 11.1, 11.12**

import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import {
  boxFillArbitraries,
  conduitArbitraries,
  fixtures,
  motorArbitraries,
} from "../../test/support/arbitraries";
import { buildBoxFill } from "./calc/boxFill";
import { buildConduitFill } from "./calc/conduitFill";
import { buildMotor } from "./calc/motor";
import { LABELS } from "../copy/strings";
import { fillShareOf, toDiagramVM, type DiagramKind } from "./diagramModel";
import { formatOutput } from "./resultRows";

const KEY_LABELS: Record<string, string> = {
  needed: LABELS.volumeNeeded,
  boxVolume: LABELS.boxVolume,
  totalArea: LABELS.totalConductorArea,
  allowedArea: LABELS.allowedArea,
  tableCurrent: LABELS.tableCurrent,
  minAmpacity: LABELS.minConductorAmpacity,
  maxBreaker: LABELS.calculatedMaximum,
};

const cases = [
  {
    kind: "box" as DiagramKind,
    plugin: buildBoxFill(fixtures.boxFill),
    label: fixtures.boxFill.calcLabel,
    arb: boxFillArbitraries(),
    keys: ["needed", "boxVolume"],
  },
  {
    kind: "conduit" as DiagramKind,
    plugin: buildConduitFill(fixtures.conduit),
    label: fixtures.conduit.calcLabel,
    arb: conduitArbitraries(),
    keys: ["totalArea", "allowedArea"],
  },
  {
    kind: "motor" as DiagramKind,
    plugin: buildMotor(fixtures.motor),
    label: fixtures.motor.calcLabel,
    arb: motorArbitraries(),
    keys: ["tableCurrent", "minAmpacity", "maxBreaker"],
  },
];

describe("Property 18: Fill share is capped and proportional, and the description is complete", () => {
  it("fillShareOf lies in 0..1 and equals needed / capacity when that is at most 1", () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0, max: 1e6, noNaN: true }),
        fc.double({ min: 1e-3, max: 1e6, noNaN: true }),
        (needed, capacity) => {
          const share = fillShareOf(needed, capacity);
          expect(share).toBeGreaterThanOrEqual(0);
          expect(share).toBeLessThanOrEqual(1);
          if (needed / capacity <= 1) expect(share).toBe(needed / capacity);
          else expect(share).toBe(1);
        },
      ),
      { numRuns: 100 },
    );
  });

  for (const c of cases) {
    it(`the ${c.kind} description holds the label, key numbers, and every part's state text`, () => {
      fc.assert(
        fc.property(fc.oneof(c.arb.valid, c.arb.boundary), (fields) => {
          const r = c.plugin.calculate(fields);
          expect(r.kind).toBe("ok");
          if (r.kind !== "ok") return;
          const vm = toDiagramVM(r, { kind: c.kind, calcLabel: c.label });
          expect(vm.title.length).toBeGreaterThan(0);
          expect(vm.description).toContain(c.label);
          for (const k of c.keys) {
            const shown = formatOutput(c.kind, k, r.numbers[k]);
            if (shown !== null) expect(vm.description).toContain(`${KEY_LABELS[k]} ${shown}`);
          }
          for (const p of vm.parts) expect(vm.description).toContain(p.stateText);
        }),
        { numRuns: 100 },
      );
    });
  }
});
