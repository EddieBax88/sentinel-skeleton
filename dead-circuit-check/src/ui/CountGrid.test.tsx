import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { fictionalBoxFill } from "../../test/fixtures/fictionalBoxFill";
import { fictionalConduit } from "../../test/fixtures/fictionalConduit";
import { fictionalMotor } from "../../test/fixtures/fictionalMotor";
import { withSizes } from "../../test/support/withSizes";
import { boxFillData } from "../data/boxFill.data";
import type { BoxFillDataSet } from "../data/types";
import { buildBoxFill } from "../logic/calc/boxFill";
import { buildConduitFill } from "../logic/calc/conduitFill";
import { buildMotor } from "../logic/calc/motor";
import { createCalcRegistry, type AnyDataSet, type CalculatorEntry } from "../logic/registry";
import { CountGrid, type CountGridSpec } from "./CountGrid";
import { LiveCalculator } from "./LiveCalculator";

// Validates: Requirements 8.1 to 8.9, 12.11 (D21)

afterEach(cleanup);

const GROUPS = [
  { id: "conductors", label: "Conductors", unit: "" },
  { id: "devices", label: "Devices", unit: "" },
  { id: "grounds", label: "Equipment grounds", unit: "" },
];

function specFor(ds: BoxFillDataSet, units: Readonly<Record<string, string>> = {}): CountGridSpec {
  return {
    groups: GROUPS.map((g) => ({ ...g, unit: units[g.id] ?? "" })),
    sizes: Object.entries(ds.conductorSizes).map(([key, s]) => ({ key, label: s.label })),
    fieldName: (g, k) => `${g}.${k}`,
  };
}

function live(ds: AnyDataSet, build: (d: never) => CalculatorEntry["plugin"]) {
  const registry = createCalcRegistry([{ plugin: build(ds as never), dataSet: ds } as CalculatorEntry]);
  return render(<LiveCalculator registry={registry} calcId={ds.calcId} buildMode="test" />);
}

describe("CountGrid on the shipped box fill Data_Set and on fixtures", () => {
  it.each([
    ["the shipped box fill", boxFillData],
    ["the fictional fixture", fictionalBoxFill],
    ["a generated Data_Set with one size", withSizes(1)],
    ["a generated Data_Set with more sizes than the fixture", withSizes(Object.keys(fictionalBoxFill.conductorSizes).length + 3)],
  ])("%s: one row for each group and one cell for each size", (_name, ds) => {
    live(ds, buildBoxFill as never);
    const rows = Array.from(document.querySelectorAll("[data-count-row]"));
    expect(rows.length).toBe(GROUPS.length);
    for (const row of rows) {
      expect(row.querySelectorAll("[data-count-cell]").length).toBe(Object.keys(ds.conductorSizes).length);
    }
  });

  it("shows the unit text of a group, tied to each of its cells", () => {
    const ds = withSizes(3, { conductors: "fixture count" });
    live(ds, buildBoxFill as never);
    const row = document.querySelector('[data-count-row="conductors"]') as HTMLElement;
    expect(within(row).getByText("fixture count")).toBeTruthy();
    const unit = within(row).getByText("fixture count");
    for (const input of Array.from(row.querySelectorAll("input"))) {
      expect(input.getAttribute("aria-describedby")?.split(" ")).toContain(unit.id);
    }
    const other = document.querySelector('[data-count-row="devices"]') as HTMLElement;
    expect(other.textContent).not.toContain("fixture count");
  });

  it("keeps the range of each cell from the Data_Set", () => {
    live(fictionalBoxFill, buildBoxFill as never);
    for (const [group, range] of Object.entries(fictionalBoxFill.ranges)) {
      for (const key of Object.keys(fictionalBoxFill.conductorSizes)) {
        const input = document.querySelector(`[data-count-cell="${group}.${key}"] input`) as HTMLInputElement | null;
        if (!input) continue;
        expect(input.getAttribute("min")).toBe(String(Math.max(0, range.min)));
        expect(input.getAttribute("max")).toBe(String(range.max));
      }
    }
  });

  it("puts the error message next to its input, with aria-describedby and aria-invalid", () => {
    const first = Object.keys(fictionalBoxFill.conductorSizes)[0] as string;
    const name = `devices.${first}`;
    render(<CountGrid spec={specFor(fictionalBoxFill)} meta={{}} fields={{}} error={{ field: name, message: "Too many." }} onChange={() => {}} />);
    const row = document.querySelector('[data-count-row="devices"]') as HTMLElement;
    const message = within(row).getByText(/Too many\./);
    const input = row.querySelector(`[data-count-cell="${name}"] input`) as HTMLInputElement;
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")?.split(" ")).toContain(message.id);
    for (const other of Array.from(document.querySelectorAll("input")).filter((i) => i !== input)) {
      expect(other.getAttribute("aria-invalid")).toBeNull();
      expect(other.getAttribute("aria-describedby") ?? "").not.toContain(message.id);
    }
    expect(document.querySelectorAll("[data-count-row]:not([data-count-row=devices]) p").length).toBe(0);
  });

  it("lets the cells wrap inside their row, with fixed 5.5rem cells and 8 pixel gaps", () => {
    live(withSizes(9), buildBoxFill as never);
    const row = document.querySelector("[data-count-row]") as HTMLElement;
    expect(row.className.split(/\s+/)).toEqual(expect.arrayContaining(["flex", "flex-wrap", "gap-2"]));
    for (const cell of Array.from(row.querySelectorAll("[data-count-cell]"))) {
      expect(cell.className.split(/\s+/)).toContain("w-[5.5rem]");
      const input = cell.querySelector("input") as HTMLElement;
      expect(input.className).toContain("min-h-[44px]");
      expect(input.className).toContain("min-w-[44px]");
    }
  });

  it("tabs row by row, then cell by cell", async () => {
    const user = userEvent.setup();
    live(fictionalBoxFill, buildBoxFill as never);
    const expected = Array.from(document.querySelectorAll<HTMLInputElement>("[data-count-row] input"));
    const first = expected[0] as HTMLElement;
    first.focus();
    const visited: Element[] = [first];
    for (let i = 1; i < expected.length; i++) {
      await user.tab();
      visited.push(document.activeElement as Element);
    }
    expect(visited).toEqual(expected);
    const names = expected.map((i) => i.closest("[data-count-cell]")?.getAttribute("data-count-cell"));
    const sizeCount = Object.keys(fictionalBoxFill.conductorSizes).length;
    expect(names.slice(0, sizeCount).every((n) => n?.startsWith("conductors."))).toBe(true);
    expect(names[sizeCount]?.startsWith("devices.")).toBe(true);
  });
});

describe("the other forms and the control count", () => {
  it.each([
    ["conduit fill", fictionalConduit, buildConduitFill],
    ["motor", fictionalMotor, buildMotor],
  ])("%s renders no grid", (_name, ds, build) => {
    live(ds, build as never);
    expect(screen.queryByTestId("count-grid")).toBeNull();
    expect(document.querySelector("[data-count-row]")).toBeNull();
  });

  it.each([
    ["box fill", fictionalBoxFill, buildBoxFill],
    ["conduit fill", fictionalConduit, buildConduitFill],
    ["motor", fictionalMotor, buildMotor],
  ])("%s has one control for each input descriptor", (_name, ds, build) => {
    live(ds as AnyDataSet, build as never);
    const plugin = (build as (d: never) => CalculatorEntry["plugin"])(ds as never);
    const form = document.querySelector('section[aria-label="Inputs"] form') as HTMLElement;
    expect(form.querySelectorAll("input, select, textarea").length).toBe(plugin.inputs.length);
  });
});
