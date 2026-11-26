import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { shippedEntries } from "../App";
import type { BoxFillDataSet, ConduitFillDataSet, MotorDataSet } from "../data/types";
import { kindOf } from "../../test/support/bookMapLists";
import { widestFit } from "../../test/support/meterFit";
import { summarize } from "./rungModel";

// DL-P6. Validates: Requirements 6.1, 6.2
// For inputs generated inside each input's declared range of each shipped Data_Set, the meter reading is
// never longer than the widest reading the meter holds on one line (read from rung.css at test time).

const RUNS = { numRuns: 300 };
const entries = shippedEntries();
const max = widestFit();

function fieldsArb(i: number): fc.Arbitrary<Record<string, string | number>> {
  const ds = entries[i]!.dataSet;
  const kind = kindOf(ds);
  if (kind === "box") {
    const b = ds as BoxFillDataSet;
    const sizes = Object.keys(b.conductorSizes);
    const counts: Record<string, fc.Arbitrary<number>> = {};
    for (const group of ["conductors", "devices", "grounds"] as const) {
      const r = b.ranges[group] ?? { min: 0, max: 0 };
      for (const s of sizes) counts[`${group}.${s}`] = fc.integer({ min: Math.max(0, r.min), max: r.max });
    }
    return fc.record({ box: fc.constantFrom(...Object.keys(b.boxes)), clamps: fc.constantFrom("none", "present"), ...counts });
  }
  if (kind === "conduit") {
    const c = ds as ConduitFillDataSet;
    const keys = Object.keys(c.conductors);
    const total = c.rules?.maxTotalCount.value ?? 0;
    return fc
      .record({ conduit: fc.constantFrom(...Object.keys(c.conduits)), counts: fc.array(fc.integer({ min: 0, max: total }), { minLength: keys.length, maxLength: keys.length }) })
      .map(({ conduit, counts }) => {
        let left = total;
        const fields: Record<string, string | number> = { conduit };
        keys.forEach((k, j) => {
          const n = Math.min(counts[j]!, left);
          left -= n;
          fields[`conductors.${k}`] = n;
        });
        return fields;
      });
  }
  const m = ds as MotorDataSet;
  return fc.record({
    motor: fc.constantFrom(...Object.keys(m.motors)),
    voltage: fc.constantFrom(...Object.keys(m.voltages)),
    phase: fc.constantFrom(...Object.keys(m.phases)),
    nameplate: fc.constant(""),
    chosenConductor: fc.constant(""),
    chosenBreaker: fc.constant(""),
  });
}

describe("DL-P6: every reading the shipped Data_Sets give fits the meter", () => {
  it.each(entries.map((e, i) => [e.dataSet.calcLabel, i] as const))("%s", (_label, i) => {
    const e = entries[i]!;
    fc.assert(
      fc.property(fieldsArb(i), (fields) => {
        const reading = summarize(kindOf(e.dataSet), e.plugin.calculate(fields as never)).meter.reading;
        expect(reading.length).toBeLessThanOrEqual(max);
      }),
      RUNS,
    );
  });
});
