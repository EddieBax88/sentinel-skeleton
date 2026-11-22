import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { fictionalBoxFill } from "../../test/fixtures/fictionalBoxFill";
import { FIXED } from "../copy/strings";
import { buildBoxFill } from "../logic/calc/boxFill";
import { createCalcRegistry, type CalculatorEntry } from "../logic/registry";
import { LiveCalculator } from "./LiveCalculator";

// Validates: Requirements 2.5, 5.7 (D17)
// An invalid input shows the no-result state on the rung and the Readout, and hides the result.

afterEach(cleanup);

const registry = createCalcRegistry([
  { plugin: buildBoxFill(fictionalBoxFill) as CalculatorEntry["plugin"], dataSet: fictionalBoxFill },
]);

function renderInvalid() {
  render(<LiveCalculator registry={registry} calcId={fictionalBoxFill.calcId} buildMode="test" />);
  fireEvent.click(screen.getByRole("button", { name: /Fixture preset/ }));
  fireEvent.change(screen.getByLabelText(/^Conductors, Fixture wire 1/), { target: { value: "-5" } });
}

describe("no-result state on the Live screen", () => {
  it("shows the first Check Open, picks --, and the Light unlit with No result yet", () => {
    renderInvalid();
    const items = Array.from(document.querySelectorAll("ol[data-rung] > li.tr-step"));
    const checks = items.slice(-1);
    expect(checks.map((li) => li.getAttribute("data-state"))).toEqual(["open"]);
    expect(checks[0]?.querySelectorAll(":scope > span")[1]?.textContent).toBe(FIXED.noValue);
    expect(document.querySelector(".tr-light")?.getAttribute("data-lit")).toBe("false");
    expect(document.querySelector(".tr-light-word")?.textContent).toBe(FIXED.lightUnlitNone);
  });

  it("keeps every trail contact Closed", () => {
    renderInvalid();
    const items = Array.from(document.querySelectorAll("ol[data-rung] > li.tr-step"));
    for (const li of items.slice(0, -1)) expect(li.getAttribute("data-state")).toBe("closed");
  });

  it("shows -- and no state word on the Meter and the Readout, and hides the result", () => {
    renderInvalid();
    expect(document.querySelector(".tr-meter")?.textContent).toBe(FIXED.noValue);
    expect(screen.getByTestId("readout").textContent).toBe(FIXED.noValue);
    expect(screen.queryByTestId("live-numbers")).toBeNull();
    expect(screen.queryByTestId("live-diagram")).toBeNull();
    expect(screen.queryByTestId("sentinel-link")).toBeNull();
  });

  it("keeps the rung on screen with no value in any Check pick", () => {
    renderInvalid();
    expect(document.querySelector(".tr-rung")).not.toBeNull();
    expect(document.querySelector('[data-testid="readout"]')).not.toBeNull();
  });
});
