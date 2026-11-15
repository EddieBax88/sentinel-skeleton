// Property test for the field round trip, using the fictional fixtures only.
// Feature: dead-circuit-check, Property 28: Field parsing round trip
// **Validates: Requirements 6.1, 7.1, 8.1, 12.1, 12.6**

import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import {
  boxFillArbitraries,
  conduitArbitraries,
  fixtures,
  motorArbitraries,
} from "../../../test/support/arbitraries";
import * as box from "./boxFill";
import * as conduit from "./conduitFill";
import * as motor from "./motor";

const RUNS = { numRuns: 100 };

/** Typed inputs come from fixture-built field sets that each parser accepts. */
function typedInputs<T>(
  fields: fc.Arbitrary<Record<string, string | number>>,
  parse: (f: Record<string, string | number>) => { ok: boolean; value?: T },
): fc.Arbitrary<T> {
  return fields.map((f) => {
    const r = parse(f);
    if (!r.ok) throw new Error("fixture arbitrary produced fields the parser rejects");
    return r.value as T;
  });
}

describe("Property 28: Field parsing round trip", () => {
  it("box fill: parseFields(toFields(input)) equals the input", () => {
    const ds = fixtures.boxFill;
    const arbs = boxFillArbitraries(ds);
    const inputs = typedInputs(fc.oneof(arbs.valid, arbs.boundary), (f) => box.parseFields(ds, f));
    fc.assert(
      fc.property(inputs, (input) => {
        const back = box.parseFields(ds, box.toFields(input));
        expect(back).toEqual({ ok: true, value: input });
      }),
      RUNS,
    );
  });

  it("conduit fill: parseFields(toFields(input)) equals the input", () => {
    const ds = fixtures.conduit;
    const arbs = conduitArbitraries(ds);
    const inputs = typedInputs(fc.oneof(arbs.valid, arbs.boundary), (f) => conduit.parseFields(ds, f));
    fc.assert(
      fc.property(inputs, (input) => {
        const back = conduit.parseFields(ds, conduit.toFields(input));
        expect(back).toEqual({ ok: true, value: input });
      }),
      RUNS,
    );
  });

  it("motor: parseFields(toFields(input)) equals the input", () => {
    const ds = fixtures.motor;
    const arbs = motorArbitraries(ds);
    const inputs = typedInputs(fc.oneof(arbs.valid, arbs.boundary), (f) => motor.parseFields(ds, f));
    fc.assert(
      fc.property(inputs, (input) => {
        const back = motor.parseFields(ds, motor.toFields(input));
        expect(back).toEqual({ ok: true, value: input });
      }),
      RUNS,
    );
  });

  it("every box fill fixture preset resolves to its typed input", () => {
    const ds = fixtures.boxFill;
    const sizes = Object.keys(ds.conductorSizes);
    const zeroed = (counts: Readonly<Record<string, number>>) =>
      Object.fromEntries(sizes.map((k) => [k, counts[k] ?? 0]));
    const keys = Object.keys(ds.presets);
    expect(keys.length).toBeGreaterThan(0);
    fc.assert(
      fc.property(fc.constantFrom(...keys), (key) => {
        const p = ds.presets[key];
        expect(Object.keys(ds.boxes)).toContain(p.box);
        const expected = {
          box: p.box,
          clamps: p.clamps,
          conductors: zeroed(p.conductors),
          devices: zeroed(p.devices),
          grounds: zeroed(p.grounds),
        };
        expect(box.parseFields(ds, box.toFields(expected))).toEqual({ ok: true, value: expected });
      }),
      RUNS,
    );
  });

  it("every conduit fixture preset resolves to its typed input", () => {
    const ds = fixtures.conduit;
    const sizes = Object.keys(ds.conductors);
    const keys = Object.keys(ds.presets);
    expect(keys.length).toBeGreaterThan(0);
    fc.assert(
      fc.property(fc.constantFrom(...keys), (key) => {
        const p = ds.presets[key];
        expect(Object.keys(ds.conduits)).toContain(p.conduit);
        const expected = {
          conduit: p.conduit,
          counts: Object.fromEntries(sizes.map((k) => [k, p.conductors[k] ?? 0])),
        };
        expect(conduit.parseFields(ds, conduit.toFields(expected))).toEqual({
          ok: true,
          value: expected,
        });
      }),
      RUNS,
    );
  });

  it("every motor fixture preset resolves to its typed input", () => {
    const ds = fixtures.motor;
    const keys = Object.keys(ds.presets);
    expect(keys.length).toBeGreaterThan(0);
    fc.assert(
      fc.property(fc.constantFrom(...keys), (key) => {
        const p = ds.presets[key];
        const expected = {
          motor: p.motor,
          voltage: p.voltage,
          phase: p.phase,
          nameplate: p.sampleNameplate ?? null,
          chosenConductor: p.chosenConductor ?? null,
          chosenBreaker: p.chosenBreaker ?? null,
        };
        expect(motor.parseFields(ds, motor.toFields(expected))).toEqual({ ok: true, value: expected });
      }),
      RUNS,
    );
  });
});
