// Live conduit view tests, using the fictional fixture only.
// Validates: Requirements 7.2, 7.3, 7.13, 21.11

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { fictionalConduit } from "../../test/fixtures/fictionalConduit";
import { FIXED } from "../copy/strings";
import { buildConduitFill } from "../logic/calc/conduitFill";
import { createCalcRegistry } from "../logic/registry";
import { LiveCalculator } from "./LiveCalculator";
import { clearInputs } from "../../test/support/clearInputs";

const ds = fictionalConduit;

function setup() {
  const registry = createCalcRegistry([{ plugin: buildConduitFill(ds), dataSet: ds }]);
  return render(<LiveCalculator registry={registry} calcId={ds.calcId} buildMode="development" />);
}

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(new RegExp(label)), { target: { value } });
}

function pick(conduit: string) {
  fireEvent.change(screen.getByLabelText(/^Conduit/), { target: { value: conduit } });
}

function numbers(): Record<string, string> {
  const out: Record<string, string> = {};
  const box = screen.getByTestId("live-numbers");
  for (const dt of Array.from(box.querySelectorAll("dt"))) {
    out[dt.textContent ?? ""] = dt.nextElementSibling?.textContent ?? "";
  }
  return out;
}

describe("Live conduit view", () => {
  it("adds mixed sizes and judges them against the allowed area", () => {
    setup();
    pick("fixture-tube-2");
    type("Fixture wire 1", "3");
    type("Fixture wire 2", "2");
    // 3 x 1 + 2 x 2 = 7 against 6 allowed (five wires).
    expect(numbers()["Total conductor area"]).toBe("7 sq in.");
    expect(numbers()["Allowed area"]).toBe("6 sq in.");
    expect(screen.getByTestId("live-status-fill").getAttribute("data-state")).toBe("over");
    expect(screen.getByTestId("live-status-fill").textContent).toContain(FIXED.statusOverLimit);

    pick("fixture-tube-3");
    expect(numbers()["Allowed area"]).toBe("12 sq in.");
    expect(screen.getByTestId("live-status-fill").getAttribute("data-state")).toBe("within");
    expect(screen.getByTestId("live-status-fill").textContent).toContain(FIXED.statusWithinLimit);
  });

  it("accepts a total of 1 and a total of 2", () => {
    setup();
    clearInputs();
    pick("fixture-tube-1");
    type("Fixture wire 4", "1");
    expect(numbers()["Conductors"]).toBe("1");
    expect(screen.queryByTestId("live-invalid-message")).toBeNull();

    type("Fixture wire 4", "");
    type("Fixture wire 1", "1");
    type("Fixture wire 2", "1");
    expect(numbers()["Conductors"]).toBe("2");
    expect(screen.queryByTestId("live-invalid-message")).toBeNull();
  });

  it("shows the invalid message and no result when the total is below 1", () => {
    setup();
    pick("fixture-tube-1");
    type("Fixture wire 1", "1");
    expect(screen.getByTestId("live-numbers")).toBeTruthy();

    type("Fixture wire 1", "0");
    expect(screen.getByTestId("live-invalid-message").textContent).toContain(
      "Enter at least one conductor.",
    );
    expect(screen.queryByTestId("live-numbers")).toBeNull();
    expect(screen.queryByTestId("live-status")).toBeNull();
  });

  it("lists only Table of Contents Lookup in the Trail panel", () => {
    setup();
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(1);
    expect(radios[0]!.textContent).toContain(FIXED.methodToc);
    expect(radios[0]!.getAttribute("aria-checked")).toBe("true");
    expect(screen.queryByText(FIXED.methodIndex)).toBeNull();
  });
});
