// Live-versus-step consistency: the Live size marks are each size's own status from `calculate`,
// with no minimum rule. Fictional fixture only.
// Validates: Requirements 21.12, 23.7, 23.9

import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { fictionalConduit } from "../../test/fixtures/fictionalConduit";
import { FIXED } from "../copy/strings";
import { buildConduitFill } from "../logic/calc/conduitFill";
import { createCalcRegistry } from "../logic/registry";
import { LiveCalculator } from "./LiveCalculator";

const ds = fictionalConduit;
const plugin = buildConduitFill(ds);
const registry = createCalcRegistry([{ plugin, dataSet: ds }]);

function setup(conduit: string, counts: Record<string, number>) {
  const view = render(<LiveCalculator registry={registry} calcId={ds.calcId} buildMode="development" />);
  fireEvent.change(screen.getByLabelText("Conduit"), { target: { value: conduit } });
  for (const [key, n] of Object.entries(counts)) {
    fireEvent.change(screen.getByLabelText(new RegExp(ds.conductors[key].label)), {
      target: { value: String(n) },
    });
  }
  return view;
}

function liveStatuses(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const el of screen.getAllByTestId("live-size-mark")) {
    out[el.getAttribute("data-key") as string] = el.getAttribute("data-status") as string;
  }
  return out;
}

function calcStatuses(conduit: string, counts: Record<string, number>): Record<string, string> {
  const fields: Record<string, string | number> = { conduit };
  for (const [k, v] of Object.entries(counts)) fields[`conductors.${k}`] = v;
  const r = plugin.calculate(fields);
  if (r.kind !== "ok") throw new Error("expected ok");
  return Object.fromEntries(r.candidates.conduit.map((c) => [c.key, c.status as string]));
}

describe("Live size marks match calculate", () => {
  // 3 x wire-1 + 2 x wire-2: total area 7, five wires. Tubes 1 and 2 are over; 3, 4, 5 fit.
  const counts = { "fixture-wire-1": 3, "fixture-wire-2": 2 };

  it("marks every fitting size within the limit, including sizes that are not the smallest", () => {
    setup("fixture-tube-2", counts);
    const live = liveStatuses();
    expect(live).toEqual({
      "fixture-tube-1": "over",
      "fixture-tube-2": "over",
      "fixture-tube-3": "within",
      "fixture-tube-4": "within",
      "fixture-tube-5": "within",
    });
    const marks = screen.getAllByTestId("live-size-mark");
    for (const key of ["fixture-tube-4", "fixture-tube-5"]) {
      const el = marks.find((m) => m.getAttribute("data-key") === key) as HTMLElement;
      expect(within(el).queryByText(/within the limit/)).not.toBeNull();
      expect(el.textContent).toContain(FIXED.statusWithinLimit);
    }
  });

  it("gives each size the same status as calculate", () => {
    setup("fixture-tube-2", counts);
    expect(liveStatuses()).toEqual(calcStatuses("fixture-tube-2", counts));
  });

  it("keeps matching calculate after the input changes", () => {
    setup("fixture-tube-4", { "fixture-wire-1": 1 });
    expect(liveStatuses()).toEqual(calcStatuses("fixture-tube-4", { "fixture-wire-1": 1 }));
    fireEvent.change(screen.getByLabelText(/Fixture wire 3/), { target: { value: "9" } });
    const next = { "fixture-wire-1": 1, "fixture-wire-3": 9 };
    expect(liveStatuses()).toEqual(calcStatuses("fixture-tube-4", next));
  });

  it("shows no minimum-answer text", () => {
    const { container } = setup("fixture-tube-2", counts);
    const sizes = screen.getByTestId("live-sizes-conduit");
    expect(sizes.textContent).not.toMatch(/minimum|smallest|best answer|correct size/i);
    expect(container.textContent).not.toMatch(/minimum answer|smallest size|smallest that fits/i);
  });
});
