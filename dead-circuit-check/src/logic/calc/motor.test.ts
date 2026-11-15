// Example tests for the Motor_Calculator, using the fictional fixture only.
// Validates: Requirements 8.6, 8.7, 8.10, 8.12, 8.13

import { describe, expect, it } from "vitest";
import { fictionalMotor } from "../../../test/fixtures/fictionalMotor";
import { buildMotor } from "./motor";
import type { CalcResult } from "./result";

const ds = fictionalMotor;
const plugin = buildMotor(ds);

type F = Record<string, string | number>;

const base = (motor: string, extra: F = {}): F => ({
  motor,
  voltage: "fixture-volt-a",
  phase: "fixture-phase-a",
  ...extra,
});

function ok(r: CalcResult) {
  if (r.kind !== "ok") throw new Error(`expected ok, got ${JSON.stringify(r)}`);
  return r;
}

const status = (r: CalcResult, id: string) => ok(r).parts.find((p) => p.id === id)?.status;

describe("motor calculator example tests", () => {
  it("returns an invalid result when the table has no row for the combination", () => {
    // fixture-motor-a has rows only for (volt-a, phase-a) and (volt-b, phase-b).
    const r = plugin.calculate({
      motor: "fixture-motor-a",
      voltage: "fixture-volt-a",
      phase: "fixture-phase-b",
    });
    expect(r.kind).toBe("invalid");
    const r2 = plugin.calculate({
      motor: "fixture-motor-b",
      voltage: "fixture-volt-b",
      phase: "fixture-phase-b",
    });
    expect(r2.kind).toBe("invalid");
  });

  it("leaves the whole result unchanged when only the nameplate changes", () => {
    const without = plugin.calculate(base("fixture-motor-b"));
    for (const n of [0, 1, 11, 250, 500]) {
      expect(plugin.calculate(base("fixture-motor-b", { nameplate: n }))).toEqual(without);
    }
    ok(without);
  });

  it("works the sizes from the table current", () => {
    const r = ok(plugin.calculate(base("fixture-motor-b")));
    expect(r.numbers.tableCurrent).toBe(20);
    expect(r.numbers.minAmpacity).toBe(30);
    expect(r.numbers.maxBreaker).toBe(40);
    expect(r.usedKeys.smallestConductor).toBe("fixture-cond-3");
    expect(r.usedKeys.allowedBreakerSize).toBe("fixture-brk-4");
  });

  it("checks the conductor and the breaker in opposite directions", () => {
    // Motor B: smallest conductor is 3, largest allowed breaker is 4.
    const small = plugin.calculate(
      base("fixture-motor-b", { chosenConductor: "fixture-cond-2", chosenBreaker: "fixture-brk-3" }),
    );
    expect(status(small, "conductors")).toBe("over"); // smaller than the minimum
    expect(status(small, "breaker")).toBe("within"); // smaller than the maximum

    const large = plugin.calculate(
      base("fixture-motor-b", { chosenConductor: "fixture-cond-5", chosenBreaker: "fixture-brk-5" }),
    );
    expect(status(large, "conductors")).toBe("within"); // larger than the minimum
    expect(status(large, "breaker")).toBe("over"); // larger than the maximum

    const edge = plugin.calculate(
      base("fixture-motor-b", { chosenConductor: "fixture-cond-3", chosenBreaker: "fixture-brk-4" }),
    );
    expect(status(edge, "conductors")).toBe("within");
    expect(status(edge, "breaker")).toBe("within");
  });

  it("keeps every breaker output in the Data_Set list", () => {
    const ratings = Object.values(ds.breakerSizes).map((b) => b.rating.value);
    for (const motor of Object.keys(ds.motors)) {
      const res = plugin.calculate(base(motor));
      if (res.kind !== "ok") continue;
      expect(ratings).toContain(res.numbers.allowedBreaker);
      expect(res.usedKeys.allowedBreakerSize in ds.breakerSizes).toBe(true);
      for (const c of res.candidates.breaker ?? []) expect(c.key in ds.breakerSizes).toBe(true);
    }
    // Motor C: maximum 60 is not in the list; the "down" rule picks 50, not 60.
    const c = ok(plugin.calculate(base("fixture-motor-c")));
    expect(c.numbers.maxBreaker).toBe(60);
    expect(c.numbers.allowedBreaker).toBe(50);
  });
});
