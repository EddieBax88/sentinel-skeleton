// Invariant coverage: every declared invariant of every Calculator runs through the app-owned
// runner on fixture-built arbitraries. Fictional fixtures only.
// **Validates: Requirements 15.1, 15.2, 15.3, 15.4**

import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import {
  boxFillArbitraries,
  conduitArbitraries,
  motorArbitraries,
  fixtures,
} from "../../../test/support/arbitraries";
import { runInvariants } from "../../../test/support/runInvariants";
import { buildBoxFill } from "./boxFill";
import { buildConduitFill } from "./conduitFill";
import { buildMotor } from "./motor";

const MIN_RUNS = 100;

const calculators = [
  { plugin: buildBoxFill(fixtures.boxFill), arbs: boxFillArbitraries() },
  { plugin: buildConduitFill(fixtures.conduit), arbs: conduitArbitraries() },
  { plugin: buildMotor(fixtures.motor), arbs: motorArbitraries() },
];

describe("invariant coverage", () => {
  for (const { plugin, arbs } of calculators) {
    describe(plugin.id, () => {
      // One arbitrary per invariant id, so a missing entry is named below.
      const perInvariant = Object.fromEntries(
        plugin.invariants.map((inv) => [inv.id, fc.oneof(arbs.valid, arbs.boundary)]),
      );

      it("declares at least one invariant with unique ids", () => {
        const ids = plugin.invariants.map((i) => i.id);
        expect(ids.length).toBeGreaterThan(0);
        expect(new Set(ids).size).toBe(ids.length);
      });

      it("has an arbitrary for every invariant and every invariant passes", () => {
        const reports = runInvariants(plugin, perInvariant, { numRuns: MIN_RUNS });
        expect(reports).toHaveLength(plugin.invariants.length);
        for (const report of reports) {
          const missing = report.counterexample?.startsWith("No arbitrary supplied") ?? false;
          expect(
            missing,
            `Calculator "${plugin.id}" invariant "${report.invariantId}" has no arbitrary`,
          ).toBe(false);
          expect(
            report.status,
            `Calculator "${plugin.id}" invariant "${report.invariantId}" failed: ${report.counterexample}`,
          ).toBe("pass");
        }
      });
    });
  }

  it("reports a missing arbitrary as a failure naming the invariant", () => {
    const { plugin, arbs } = calculators[0];
    const [first, ...rest] = plugin.invariants;
    const partial = Object.fromEntries(rest.map((inv) => [inv.id, arbs.valid]));
    const report = runInvariants(plugin, partial, { numRuns: MIN_RUNS }).find(
      (r) => r.invariantId === first.id,
    );
    expect(report?.status).toBe("fail");
    expect(report?.counterexample).toContain(first.id);
  });

  it("conduit Calculator declares no \"stays over\" invariant", () => {
    const conduit = calculators[1].plugin;
    for (const inv of conduit.invariants) {
      expect(inv.id).not.toMatch(/stays[-_ ]?over|once[-_ ]?over/i);
    }
  });
});
