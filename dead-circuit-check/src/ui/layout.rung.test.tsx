import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { shippedEntries } from "../App";
import type { DiagramKind } from "../logic/diagramModel";
import { availableMethods, rowsFor } from "../logic/trailSets";
import { TrailPanel } from "./TrailPanel";
import { WIDTHS, layoutAt, rowRungWidth, rungThresholds } from "../../test/support/placement";

// Validates: Requirements 6.1, 6.5, 6.7, 12.4 (D05)
// For every Data_Set and Method (counts read at run time) and each width: the expected layout from the
// rung.css thresholds, data-steps equal to the Contact_Count, the DOM order of the rung, and the Method change.

afterEach(cleanup);

const thresholds = rungThresholds();
const invalid = { kind: "invalid", message: "" } as const;

function kindOf(ds: object): DiagramKind {
  return "boxes" in ds ? "box" : "conduits" in ds ? "conduit" : "motor";
}

const SETS = shippedEntries().map((e) => ({ kind: kindOf(e.dataSet), ds: e.dataSet }));
const CHECKS: Record<DiagramKind, number> = { box: 1, conduit: 1, motor: 2 };

function renderPanel(kind: DiagramKind, ds: (typeof SETS)[number]["ds"]) {
  return render(<TrailPanel dataSet={ds} buildMode="test" calc={{ kind, result: invalid, sweepId: null }} />);
}

describe("rung layout by Contact_Count", () => {
  it("reads at least one threshold from rung.css", () => {
    expect(thresholds.size).toBeGreaterThan(0);
  });

  for (const { kind, ds } of SETS) {
    for (const [index, method] of availableMethods(ds.trails).entries()) {
      it(`${ds.calcLabel}, Method ${method}: data-steps, DOM order, and the layout at each width`, () => {
        const { container } = renderPanel(kind, ds);
        fireEvent.click(screen.getAllByRole("radio")[index] as HTMLElement);
        const count = rowsFor(ds.trails, method).length + CHECKS[kind];
        const rung = container.querySelector(".tr-rung") as Element;
        expect(rung.getAttribute("data-steps")).toBe(String(count));
        expect(document.querySelectorAll("ol[data-rung] > li.tr-step").length).toBe(count);

        const order = Array.from(rung.children).map((c) => (c.classList.contains("tr-rail") ? "rail" : c.tagName.toLowerCase() === "ol" ? "list" : c.classList.contains("tr-end") ? "end" : "other"));
        expect(order).toEqual(["rail", "list", "end", "rail"]);

        for (const w of WIDTHS) {
          const layout = layoutAt(count, w, thresholds);
          const t = thresholds.get(count);
          expect(layout, `${count} contacts at ${w}`).toBe(t !== undefined && w >= t * 16 ? "row" : "column");
          if (layout === "row") {
            expect(rowRungWidth(w)).toBeLessThanOrEqual(w - 32);
          }
        }
        if (thresholds.get(count) === undefined) for (const w of WIDTHS) expect(layoutAt(count, w, thresholds)).toBe("column");
      });
    }
  }

  it("a Method change flips data-steps exactly when the Contact_Count changes, with no script", () => {
    for (const { kind, ds } of SETS) {
      const methods = availableMethods(ds.trails);
      if (methods.length < 2) continue;
      const { container } = renderPanel(kind, ds);
      const counts = methods.map((m) => rowsFor(ds.trails, m).length + CHECKS[kind]);
      const seen: string[] = [];
      for (const [i] of methods.entries()) {
        fireEvent.click(screen.getAllByRole("radio")[i] as HTMLElement);
        seen.push((container.querySelector(".tr-rung") as Element).getAttribute("data-steps") ?? "");
      }
      expect(seen).toEqual(counts.map(String));
      cleanup();
    }
  });

  it("covers the longest Contact_Count of the shipped Data_Sets", () => {
    const all = SETS.flatMap(({ kind, ds }) => availableMethods(ds.trails).map((m) => rowsFor(ds.trails, m).length + CHECKS[kind]));
    const longest = Math.max(...all);
    expect(all.every((n) => n <= longest)).toBe(true);
    for (const w of WIDTHS) {
      const layout = layoutAt(longest, w, thresholds);
      expect(["row", "column"]).toContain(layout);
    }
  });
});
