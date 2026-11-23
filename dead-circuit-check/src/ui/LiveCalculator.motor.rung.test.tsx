import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { shippedEntries } from "../App";
import { FIXED, STATUS_WORDS } from "../copy/strings";
import { motorData } from "../data/motor.data";
import { createCalcRegistry } from "../logic/registry";
import { LiveCalculator } from "./LiveCalculator";

// Validates: Requirements 2.6, 2.7, 12.2 (D03)
// The rung shows No power on the breaker contact. The existing words and the Motor_Diagram still state
// each result on its own.

afterEach(cleanup);

const registry = createCalcRegistry(shippedEntries());

function renderUndersized() {
  const view = render(<LiveCalculator registry={registry} calcId={motorData.calcId} buildMode="test" />);
  const label = motorData.presets["undersized-conductor"].label;
  fireEvent.click(screen.getByRole("button", { name: new RegExp(label) }));
  return view;
}

describe("motor rung with No power on the breaker", () => {
  it("shows the conductor fault and No power on the breaker contact", () => {
    renderUndersized();
    const items = Array.from(document.querySelectorAll("ol[data-rung] > li.tr-step"));
    const states = items.map((li) => li.getAttribute("data-state"));
    expect(states.slice(-2)).toEqual(["fault", "unpowered"]);
    const badges = items.slice(-2).map((li) => li.querySelector(".tr-badge")?.textContent);
    expect(badges).toEqual([FIXED.contactFault, FIXED.contactNoPower]);
  });

  it("still states the conductor result and the breaker result each on its own", () => {
    renderUndersized();
    expect(screen.getByTestId("live-status-conductors").getAttribute("data-state")).toBe("over");
    expect(screen.getByTestId("live-status-conductors").textContent).toContain(STATUS_WORDS.min.over);
    expect(screen.getByTestId("live-status-breaker").getAttribute("data-state")).toBe("within");
    expect(screen.getByTestId("live-status-breaker").textContent).toContain(STATUS_WORDS.max.within);
  });

  it("keeps the Motor_Diagram blocks, each in its own state", () => {
    renderUndersized();
    expect(screen.getByTestId("conductors-block").getAttribute("data-state")).toBe("over");
    expect(screen.getByTestId("breaker-block").getAttribute("data-state")).toBe("within");
  });

  it("keeps the result list, the hint, and the citation", () => {
    renderUndersized();
    const numbers = screen.getByTestId("live-numbers");
    expect(numbers.querySelectorAll("dt").length).toBeGreaterThan(0);
    expect(screen.getByTestId("trail-hint").textContent).toBe(motorData.hint);
    expect(screen.getByTestId("trail-citation").textContent).toBe(motorData.citation);
  });

  it("keeps the Meter and the Readout on the Check words of Change M1", () => {
    renderUndersized();
    const word = `${FIXED.checkConductor}: ${STATUS_WORDS.min.over}`;
    expect(document.querySelector(".tr-meter")?.textContent).toContain(word);
    expect(screen.getByTestId("readout").textContent).toContain(word);
  });
});
