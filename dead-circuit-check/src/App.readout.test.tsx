import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fictionalBoxFill } from "../test/fixtures/fictionalBoxFill";
import { fictionalConduit } from "../test/fixtures/fictionalConduit";
import { App } from "./App";
import type { BoxFillDataSet } from "./data/types";
import { buildBoxFill } from "./logic/calc/boxFill";
import { buildConduitFill } from "./logic/calc/conduitFill";
import type { CalculatorEntry } from "./logic/filterCalculators";

// Validates: Requirement 3.10 (D22)
// The Readout shows only on the Live_Calculator.

vi.mock("./config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

afterEach(cleanup);

const conduitEntry: CalculatorEntry = { plugin: buildConduitFill(fictionalConduit), dataSet: fictionalConduit };

describe("Readout visibility", () => {
  it("is on the Live calculator and gone in Step_By_Step, then back", () => {
    render(<App entries={[conduitEntry]} buildMode="test" />);
    expect(screen.getByTestId("readout")).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: /Work it step by step/ }));
    expect(screen.queryByTestId("readout")).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: /Fixture preset/ }));
    expect(screen.queryByTestId("step-by-step")).not.toBeNull();
    expect(screen.queryByTestId("readout")).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: /Live calculator/ }));
    expect(screen.getByTestId("readout")).toBeTruthy();
  });

  it("is absent on the production empty message", () => {
    render(<App entries={[]} buildMode="production" />);
    expect(screen.getByTestId("empty-production")).toBeTruthy();
    expect(screen.queryByTestId("readout")).toBeNull();
  });

  it("is absent on the waiting message", () => {
    const { rules: _rules, ...rest } = fictionalBoxFill;
    const empty: BoxFillDataSet = { ...rest, boxes: {}, conductorSizes: {}, presets: {} };
    render(<App entries={[{ plugin: buildBoxFill(empty), dataSet: empty }]} buildMode="test" />);
    expect(screen.getByTestId("waiting-message")).toBeTruthy();
    expect(screen.queryByTestId("readout")).toBeNull();
  });
});
