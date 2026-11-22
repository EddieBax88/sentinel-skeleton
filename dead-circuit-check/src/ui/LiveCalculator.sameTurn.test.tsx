import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { fictionalBoxFill } from "../../test/fixtures/fictionalBoxFill";
import { clearInputs } from "../../test/support/clearInputs";
import { buildBoxFill } from "../logic/calc/boxFill";
import { createCalcRegistry, type CalculatorEntry } from "../logic/registry";
import { LiveCalculator } from "./LiveCalculator";

// Validates: Requirements 2.4, 3.7, 10.11 (D18)
// After an input change, the rung, the Readout, the Diagram, and the result show the new state in the same
// event turn. After a Preset activation, the text of the result, the Diagram, the Readout, and the Trail_Panel
// is final in the same turn.

afterEach(cleanup);

const registry = createCalcRegistry([
  { plugin: buildBoxFill(fictionalBoxFill) as CalculatorEntry["plugin"], dataSet: fictionalBoxFill },
]);

const WIRE_4 = /^Conductors, Fixture wire 4/;

function snapshot() {
  return {
    rungStates: Array.from(document.querySelectorAll("ol[data-rung] > li.tr-step")).map((li) => li.getAttribute("data-state")),
    lit: document.querySelector(".tr-light")?.getAttribute("data-lit") ?? null,
    meter: document.querySelector(".tr-meter")?.textContent ?? null,
    readout: screen.queryByTestId("readout")?.textContent ?? null,
    status: screen.queryByTestId("live-status-fill")?.getAttribute("data-state") ?? null,
    diagram: screen.queryByTestId("live-diagram")?.querySelector("svg")?.getAttribute("data-state") ?? null,
    numbers: screen.queryByTestId("live-numbers")?.textContent ?? null,
  };
}

describe("same-turn updates", () => {
  it("an input change updates the rung, Readout, Diagram, and result at once", () => {
    render(<LiveCalculator registry={registry} calcId={fictionalBoxFill.calcId} buildMode="test" />);
    fireEvent.click(screen.getByRole("button", { name: /Fixture preset/ }));
    const before = snapshot();
    expect(before.rungStates.every((state) => state === "closed")).toBe(true);
    fireEvent.change(screen.getByLabelText(WIRE_4), { target: { value: "3" } });
    const after = snapshot();
    expect(after.status).toBe("over");
    expect(after.lit).toBe("false");
    expect(after.rungStates[after.rungStates.length - 1]).toBe("fault");
    expect(after.meter).not.toBe(before.meter);
    expect(after.readout).not.toBe(before.readout);
    expect(after.diagram).toBe("over");
    expect(after.numbers).not.toBe(before.numbers);
  });

  it("the Readout equals the Meter text after every change", () => {
    render(<LiveCalculator registry={registry} calcId={fictionalBoxFill.calcId} buildMode="test" />);
    fireEvent.click(screen.getByRole("button", { name: /Fixture preset/ }));
    for (const value of ["3", "0", "1"]) {
      fireEvent.change(screen.getByLabelText(WIRE_4), { target: { value } });
      const s = snapshot();
      expect(s.readout).toBe(s.meter);
    }
  });

  it("a Preset activation gives the final text of every part in the same turn", () => {
    render(<LiveCalculator registry={registry} calcId={fictionalBoxFill.calcId} buildMode="test" />);
    clearInputs();
    const empty = snapshot();
    expect(empty.numbers).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Fixture preset/ }));
    const s = snapshot();
    expect(s.numbers).not.toBeNull();
    expect(s.diagram).not.toBeNull();
    expect(s.readout).toBe(s.meter);
    // The words are final at once; the drawing follows the sweep, which has not ticked yet.
    expect(s.rungStates.every((state) => state === "closed")).toBe(true);
    expect(document.querySelector(".tr-rung")?.getAttribute("data-complete")).toBe("false");
    expect(screen.getByTestId("trail-hint").textContent).toBe(fictionalBoxFill.hint);
  });
});
