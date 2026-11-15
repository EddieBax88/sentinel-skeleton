// Example tests for the Conduit_Fill_Calculator, using the fictional fixture only.
// Validates: Requirements 7.2, 7.3, 7.4, 7.5, 7.6, 7.13, 21.11

import { describe, expect, it } from "vitest";
import { fictionalConduit } from "../../../test/fixtures/fictionalConduit";
import { buildConduitFill, evaluateConduit } from "./conduitFill";
import type { CalcResult } from "./result";

const ds = fictionalConduit;
const plugin = buildConduitFill(ds);

function run(conduit: string, counts: Record<string, number>): CalcResult {
  const fields: Record<string, string | number> = { conduit };
  for (const [k, v] of Object.entries(counts)) fields[`conductors.${k}`] = v;
  return plugin.calculate(fields);
}

function ok(r: CalcResult) {
  if (r.kind !== "ok") throw new Error(`expected ok, got ${JSON.stringify(r)}`);
  return r;
}

describe("conduit fill example tests", () => {
  it("adds areas across mixed conductor sizes and compares to the allowed area", () => {
    // 3 x 1 + 2 x 2 = 7 area, 5 wires -> over-two column of fixture-tube-2 (6).
    const r = ok(run("fixture-tube-2", { "fixture-wire-1": 3, "fixture-wire-2": 2 }));
    expect(r.numbers.totalArea).toBe(7);
    expect(r.numbers.allowedArea).toBe(6);
    expect(r.numbers.remaining).toBe(-1);
    expect(r.overall).toBe("over");

    const fit = ok(run("fixture-tube-3", { "fixture-wire-1": 3, "fixture-wire-2": 2 }));
    expect(fit.numbers.allowedArea).toBe(12);
    expect(fit.overall).toBe("within");
  });

  it("accepts a total of 1 and a total of 2", () => {
    expect(run("fixture-tube-1", { "fixture-wire-4": 1 }).kind).toBe("ok");
    expect(run("fixture-tube-1", { "fixture-wire-1": 1, "fixture-wire-2": 1 }).kind).toBe("ok");
    expect(run("fixture-tube-1", { "fixture-wire-1": 2 }).kind).toBe("ok");
  });

  it("rejects a total below 1", () => {
    expect(run("fixture-tube-1", {}).kind).toBe("invalid");
    expect(run("fixture-tube-1", { "fixture-wire-1": 0 }).kind).toBe("invalid");
    expect(evaluateConduit(ds, "fixture-tube-1", {}).kind).toBe("invalid");
  });

  it("chooses the printed column by total count", () => {
    const one = ok(run("fixture-tube-2", { "fixture-wire-1": 1 }));
    const two = ok(run("fixture-tube-2", { "fixture-wire-1": 2 }));
    const three = ok(run("fixture-tube-2", { "fixture-wire-1": 3 }));
    expect(one.numbers.allowedArea).toBe(10);
    expect(two.numbers.allowedArea).toBe(8);
    expect(three.numbers.allowedArea).toBe(6);
    expect(one.usedKeys.column).toBe("oneWire");
    expect(two.usedKeys.column).toBe("twoWires");
    expect(three.usedKeys.column).toBe("overTwo");
  });

  it("applies the round-up note only when every conductor is the same size", () => {
    // Same size: hold count is reported (6 / 4 = 1.5 rounds up to 2).
    const same = ok(run("fixture-tube-2", { "fixture-wire-4": 3 }));
    expect(same.numbers.holdCount).toBe(2);
    expect(same.overall).toBe("over");

    // Mixed sizes: no hold count, status comes from area alone.
    const mixed = ok(run("fixture-tube-2", { "fixture-wire-1": 2, "fixture-wire-2": 1 }));
    expect(mixed.numbers.holdCount).toBeUndefined();
    expect(mixed.overall).toBe("within");
  });

  it("holds no Index route, only a Table of Contents trail", () => {
    expect(ds.trails.index).toBeUndefined();
    const trails = plugin.trails({ conduit: "fixture-tube-1" });
    expect(trails).toHaveLength(1);
    expect(trails[0]).toBe(ds.trails.toc);
  });
});
