import { cleanup, render, screen, within } from "@testing-library/react";
import * as fc from "fast-check";
import { afterEach, describe, expect, it } from "vitest";
import { fictionalBoxFill } from "../../test/fixtures/fictionalBoxFill";
import { withSizes } from "../../test/support/withSizes";
import { boxFillData } from "../data/boxFill.data";
import { buildBoxFill } from "../logic/calc/boxFill";
import { createCalcRegistry, type CalculatorEntry } from "../logic/registry";
import { LiveCalculator } from "./LiveCalculator";

// Property P12. Validates: Requirements 8.1, 8.2, 8.3, 11.13
// For a box fill Data_Set with 1 to the largest fixture count of sizes: one row for each group, one cell for
// each size, one input for each cell, each with the accessible name "group, size".

afterEach(cleanup);

/** The largest number of conductor sizes any fixture or shipped Data_Set holds, read at run time. */
const LARGEST = Math.max(Object.keys(fictionalBoxFill.conductorSizes).length, Object.keys(boxFillData.conductorSizes).length);

function show(k: number) {
  const ds = withSizes(k);
  const plugin = buildBoxFill(ds) as CalculatorEntry["plugin"];
  const registry = createCalcRegistry([{ plugin, dataSet: ds }]);
  render(<LiveCalculator registry={registry} calcId={ds.calcId} buildMode="test" />);
  return { ds, plugin };
}

describe("P12 Count_Grid", () => {
  it("has a row for each group, a cell for each size, and a named input for each cell", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: LARGEST }), (k) => {
        const { ds, plugin } = show(k);
        const sizeCount = Object.keys(ds.conductorSizes).length;
        // The groups are read from the Calculator's own input names ("conductors.<size>").
        const names = new Set(plugin.inputs.map((i) => i.name));
        const firstKey = Object.keys(ds.conductorSizes)[0] as string;
        const groups = [...new Set(plugin.inputs.map((i) => i.name.split(".")[0] as string))].filter((g) => names.has(`${g}.${firstKey}`));
        const rows = Array.from(document.querySelectorAll("[data-count-row]"));
        expect(rows.map((r) => r.getAttribute("data-count-row"))).toEqual(groups);
        for (const row of rows) {
          const group = row.getAttribute("data-count-row") as string;
          const label = row.querySelector("[id]")?.textContent as string;
          const cells = Array.from(row.querySelectorAll("[data-count-cell]"));
          expect(cells.length).toBe(sizeCount);
          for (const [key, size] of Object.entries(ds.conductorSizes)) {
            const cell = row.querySelector(`[data-count-cell="${group}.${key}"]`) as HTMLElement;
            expect(cell).not.toBeNull();
            const inputs = cell.querySelectorAll("input");
            expect(inputs.length).toBe(1);
            expect(inputs[0]).toHaveAccessibleName(`${label}, ${size.label}`);
          }
        }
        expect(document.querySelectorAll("[data-count-cell] input").length).toBe(rows.length * sizeCount);
        expect(within(screen.getByTestId("count-grid")).getAllByRole("spinbutton").length).toBe(rows.length * sizeCount);
        cleanup();
      }),
      { numRuns: 100 },
    );
  }, 120_000);
});
