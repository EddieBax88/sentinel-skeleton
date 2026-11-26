// @vitest-environment node
import { describe, expect, it } from "vitest";
import { shippedEntries } from "../../src/App";
import { summarize } from "../../src/logic/rungModel";
import { formatOutput } from "../../src/logic/resultRows";
import { presetItems } from "../../src/ui/LiveCalculator";
import type { BoxFillDataSet, ConduitFillDataSet, MotorDataSet } from "../../src/data/types";
import { kindOf } from "../support/bookMapLists";
import { RUNG_CSS, meterNumbers, meterProblems, widestFit } from "../support/meterFit";

// Guard DU-G8 (G-N). Validates: Requirements 6.1, 6.5, 6.7
// From rung.css (the light and meter cell, the meter padding and border, the first-line size and spacing)
// and the 0.6 em advance of the number font: every Preset reading and the widest reading the shipped
// Data_Sets can produce fit on one line, and the first line is at least 1rem.
// Planted cases: a reading one character longer than the widest that fits; a first-line size of 0.9375rem.

const entries = shippedEntries();

function presetReadings(): string[] {
  return entries.flatMap((e) =>
    presetItems(e.dataSet)
      .filter((p) => p.fields !== null)
      .map((p) => summarize(kindOf(e.dataSet), e.plugin.calculate(p.fields as never)).meter.reading),
  );
}

/** For each kind, the widest reading its format allows under the largest value the shipped data can give. */
function boundReadings(): string[] {
  const out: string[] = [];
  for (const e of entries) {
    const kind = kindOf(e.dataSet);
    if (kind === "box") {
      const ds = e.dataSet as BoxFillDataSet;
      let max = 0;
      for (const box of Object.keys(ds.boxes)) {
        const fields: Record<string, string | number> = { box, clamps: "present" };
        for (const group of ["conductors", "devices", "grounds"] as const) {
          for (const size of Object.keys(ds.conductorSizes)) fields[`${group}.${size}`] = ds.ranges[group]?.max ?? 0;
        }
        const r = e.plugin.calculate(fields as never);
        if (r.kind === "ok") max = Math.max(max, r.numbers.needed ?? 0);
      }
      expect(max).toBeGreaterThan(0);
      const digits = String(Math.floor(max)).length;
      out.push(formatOutput("box", "needed", Number(`${"9".repeat(digits)}.9999`))!);
    } else if (kind === "conduit") {
      const ds = e.dataSet as ConduitFillDataSet;
      const most = (ds.rules?.maxTotalCount.value ?? 0) * Math.max(...Object.values(ds.conductors).map((c) => c.area.value));
      const digits = String(Math.floor(most)).length;
      out.push(formatOutput("conduit", "totalArea", Number(`${"9".repeat(digits)}.9999`))!);
    } else {
      const ds = e.dataSet as MotorDataSet;
      const most = Math.max(...ds.tableCurrents.map((t) => t.current.value));
      const digits = String(Math.floor(most)).length;
      out.push(formatOutput("motor", "tableCurrent", Number(`${"9".repeat(digits)}.9999`))!);
    }
  }
  return out;
}

describe("DU-G8: the meter reading fits on one line", () => {
  it("reads the meter numbers from rung.css", () => {
    const n = meterNumbers();
    expect(n.textRoom).toBeGreaterThan(0);
    expect(widestFit(n)).toBeGreaterThan(0);
  });

  it("fits every Preset reading and the widest reading the data can produce, with a first line of 1rem or more", () => {
    const readings = [...presetReadings(), ...boundReadings()];
    expect(readings.length).toBeGreaterThan(entries.length);
    expect(meterProblems(readings)).toEqual([]);
  });

  it("names a reading one character too long (planted case)", () => {
    const max = widestFit();
    const planted = "9".repeat(max + 1);
    expect(meterProblems([planted])).toEqual([`"${planted}" needs ${max + 1} characters; ${max} fit`]);
  });

  it("names a first line of 0.9375rem (planted case)", () => {
    const planted = RUNG_CSS.replace(/(\.tr-meter::first-line\s*\{[^}]*font-size:\s*)[\d.]+rem/, "$10.9375rem");
    expect(planted).not.toBe(RUNG_CSS);
    expect(meterProblems([], meterNumbers(planted))).toEqual(["first-line size 15px is under 1rem"]);
  });
});
