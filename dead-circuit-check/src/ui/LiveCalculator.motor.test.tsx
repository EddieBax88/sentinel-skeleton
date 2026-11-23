// Live motor view tests. Fictional motor fixture only. No NEC values.
// Validates: Requirements 11.6, 11.7, 11.8, 11.17, 11.18, 21.3
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { fictionalMotor } from "../../test/fixtures/fictionalMotor";
import { buildMotor } from "../logic/calc/motor";
import { createCalcRegistry } from "../logic/registry";
import { LiveCalculator } from "./LiveCalculator";
import { clearInputs } from "../../test/support/clearInputs";

afterEach(cleanup);

const plugin = buildMotor(fictionalMotor);
const registry = createCalcRegistry([{ plugin, dataSet: fictionalMotor }]);

function renderMotor() {
  return render(<LiveCalculator registry={registry} calcId={fictionalMotor.calcId} buildMode="development" />);
}

function set(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

// fixture-motor-b: table current 20, minimum ampacity 30 (smallest fit is conductor 3),
// maximum breaker 40 (allowed is breaker 4).
function pickMotorB() {
  set(/Motor rating/, "fixture-motor-b");
  set(/Voltage/, "fixture-volt-a");
  set(/Phase/, "fixture-phase-a");
}

const standing = fictionalMotor.standingNote!;
const breaker = fictionalMotor.breakerExplanation!;

describe("Live motor view notes and nameplate panel", () => {
  it("shows the standing note and breaker explanation line with no nameplate", () => {
    renderMotor();
    clearInputs();
    expect(screen.getByTestId("standing-note").textContent).toContain(standing.text);
    expect(screen.getByTestId("breaker-explanation").textContent).toContain(breaker.text);
    expect(screen.queryByTestId("nameplate-panel")).toBeNull();
  });

  it("keeps both notes after a nameplate is typed and shows the side-by-side panel only then", () => {
    renderMotor();
    clearInputs();
    pickMotorB();
    expect(screen.queryByTestId("nameplate-panel")).toBeNull();

    set(/Nameplate current/, "12");
    expect(screen.getByTestId("standing-note").textContent).toContain(standing.text);
    expect(screen.getByTestId("breaker-explanation").textContent).toContain(breaker.text);
    expect(screen.getByTestId("nameplate-panel")).toBeTruthy();
    expect(screen.getByTestId("table-current").textContent).toContain("20 A");
    expect(screen.getByTestId("nameplate-current").textContent).toContain("12 A");

    set(/Nameplate current/, "");
    expect(screen.queryByTestId("nameplate-panel")).toBeNull();
    expect(screen.getByTestId("standing-note")).toBeTruthy();
  });

  it("leaves every block and number unchanged when a nameplate is typed", () => {
    renderMotor();
    pickMotorB();
    set(/Chosen conductor size/, "fixture-cond-3");
    set(/Chosen breaker rating/, "fixture-brk-4");
    const before = screen.getByTestId("live-diagram").innerHTML + screen.getByTestId("live-numbers").innerHTML;
    set(/Nameplate current/, "400");
    const after = screen.getByTestId("live-diagram").innerHTML + screen.getByTestId("live-numbers").innerHTML;
    expect(after).toBe(before);
  });
});

describe("Live motor view blocks turn red on their own", () => {
  it("turns only the conductors block red, with its own words, for a too-small conductor", () => {
    renderMotor();
    pickMotorB();
    set(/Chosen conductor size/, "fixture-cond-2");
    set(/Chosen breaker rating/, "fixture-brk-4");

    const conductors = screen.getByTestId("conductors-block");
    const brk = screen.getByTestId("breaker-block");
    expect(conductors.getAttribute("data-state")).toBe("over");
    expect(conductors.textContent).toContain("Too small");
    expect(within(conductors).getByTestId("conductors-block-icon-over")).toBeTruthy();
    expect(brk.getAttribute("data-state")).toBe("within");
    expect(brk.textContent).toContain("Within the maximum");
    expect(brk.textContent).not.toContain("Over the maximum");

    expect(screen.getByTestId("live-status-conductors").textContent).toContain("Conductors: Too small");
    expect(screen.getByTestId("live-status-breaker").textContent).toContain("Breaker: Within the maximum");
  });

  it("turns only the breaker block red, with its own words, for a too-large breaker", () => {
    renderMotor();
    pickMotorB();
    set(/Chosen conductor size/, "fixture-cond-3");
    set(/Chosen breaker rating/, "fixture-brk-5");

    const conductors = screen.getByTestId("conductors-block");
    const brk = screen.getByTestId("breaker-block");
    expect(brk.getAttribute("data-state")).toBe("over");
    expect(brk.textContent).toContain("Over the maximum");
    expect(within(brk).getByTestId("breaker-block-icon-over")).toBeTruthy();
    expect(conductors.getAttribute("data-state")).toBe("within");
    expect(conductors.textContent).toContain("Meets the minimum");

    expect(screen.getByTestId("live-status-breaker").textContent).toContain("Breaker: Over the maximum");
    expect(screen.getByTestId("live-status-conductors").textContent).toContain("Conductors: Meets the minimum");
  });

  it("turns both blocks red when both choices are wrong", () => {
    renderMotor();
    pickMotorB();
    set(/Chosen conductor size/, "fixture-cond-1");
    set(/Chosen breaker rating/, "fixture-brk-5");
    expect(screen.getByTestId("conductors-block").getAttribute("data-state")).toBe("over");
    expect(screen.getByTestId("breaker-block").getAttribute("data-state")).toBe("over");
  });
});
