import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fictionalBoxFill } from "../../test/fixtures/fictionalBoxFill";
import { walkToEnd } from "../../test/support/stepWalk";
import { App, shippedEntries } from "../App";
import type { BoxFillDataSet } from "../data/types";
import { buildBoxFill } from "../logic/calc/boxFill";
import { createCalcRegistry } from "../logic/registry";

// DU-D5. Validates: Requirements 3.2, 9.10
// No screen shows the Strip (the founder change of Nov 30, 2026, item 9).

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

afterEach(cleanup);

const strip = () => document.querySelector(".bm-strip");

describe("DU-D5: no Strip on any screen", () => {
  it("the Live calculator, the step screens and the Preset prompt", () => {
    render(<App entries={shippedEntries()} buildMode="test" />);
    expect(document.querySelector(".tr-rung")).not.toBeNull();
    expect(strip()).toBeNull();
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Mode" })).getAllByRole("radio")[1]!);
    expect(strip()).toBeNull();
    const presets = within(screen.getByRole("radiogroup", { name: "Preset" })).getAllByRole("radio");
    fireEvent.click(presets[0]!);
    expect(screen.getByTestId("step-by-step")).toBeTruthy();
    expect(strip()).toBeNull();
  });

  it("the step end screen of each shipped Calculator, which shows a rung", () => {
    const entries = shippedEntries();
    const registry = createCalcRegistry(entries);
    for (const e of entries) {
      walkToEnd(registry, e.dataSet.calcId);
      expect(document.querySelector(".tr-rung"), e.dataSet.calcLabel).not.toBeNull();
      expect(strip(), e.dataSet.calcLabel).toBeNull();
      cleanup();
    }
  });

  it("the production empty message", () => {
    render(<App entries={[]} buildMode="production" />);
    expect(screen.getByTestId("empty-production")).toBeTruthy();
    expect(strip()).toBeNull();
  });

  it("the waiting message", () => {
    const { rules: _rules, ...rest } = fictionalBoxFill;
    const empty: BoxFillDataSet = { ...rest, boxes: {}, conductorSizes: {}, presets: {} };
    render(<App entries={[{ plugin: buildBoxFill(empty), dataSet: empty }]} buildMode="test" />);
    expect(screen.getByTestId("waiting-message")).toBeTruthy();
    expect(strip()).toBeNull();
  });
});
