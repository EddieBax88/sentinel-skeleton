import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { DiagramVM, PartVM } from "../../logic/diagramModel";
import { ConduitDiagram, conductorDots, type ConduitConductor } from "./ConduitDiagram";

function makeVM(state: PartVM["state"], extra: Partial<DiagramVM> = {}): DiagramVM {
  const word = state === "over" ? "over the limit" : state === "within" ? "within the limit" : "idle";
  return {
    kind: "conduit",
    parts: [
      {
        id: "fill",
        label: "Conduit fill",
        state,
        stateText: `Conduit fill: ${word}.`,
        marker: state === "over" ? "hatch" : state === "within" ? "check" : "none",
      },
    ],
    title: "Conduit fill cross-section",
    description: `Conduit fill cross-section. Conduit fill: ${word}.`,
    ...extra,
  };
}

const conductors: ConduitConductor[] = [
  { key: "a", label: "A", count: 3, area: 10 },
  { key: "b", label: "B", count: 2, area: 20 },
];

describe("ConduitDiagram", () => {
  it("draws one circle per conductor", () => {
    render(<ConduitDiagram vm={makeVM("within")} conductors={conductors} allowedArea={200} />);
    expect(screen.getAllByTestId("conductor-circle")).toHaveLength(5);
  });

  it("draws no conductor circles for an empty list or non-positive limit", () => {
    expect(conductorDots([], 100)).toEqual([]);
    expect(conductorDots(conductors, 0)).toEqual([]);
  });

  it("draws the fill-limit mark", () => {
    render(<ConduitDiagram vm={makeVM("within")} conductors={conductors} allowedArea={200} />);
    expect(screen.getByTestId("conduit-limit-ring")).toBeTruthy();
  });

  it("shows red state, icon, and words when over", () => {
    const { container } = render(
      <ConduitDiagram
        vm={makeVM("over", { overflowText: "Over by 12 sq in." })}
        conductors={conductors}
        allowedArea={200}
      />,
    );
    expect(container.querySelector("svg")?.getAttribute("data-state")).toBe("over");
    expect(screen.getByText("Over the limit")).toBeTruthy();
    expect(screen.getByTestId("icon-over")).toBeTruthy();
    expect(screen.getByTestId("conduit-wall").getAttribute("class")).toContain("stroke-over");
    expect(screen.getByTestId("conduit-limit-ring").getAttribute("class")).toContain("stroke-over");
    expect(screen.getByText("Over by 12 sq in.")).toBeTruthy();
  });

  it("shows the within state in words with a check icon, not red", () => {
    render(<ConduitDiagram vm={makeVM("within")} conductors={conductors} allowedArea={200} />);
    expect(screen.getByText("Within the limit")).toBeTruthy();
    expect(screen.getByTestId("icon-within")).toBeTruthy();
    expect(screen.queryByTestId("icon-over")).toBeNull();
    expect(screen.getByTestId("conduit-wall").getAttribute("class")).not.toContain("stroke-over");
  });

  it("exposes an accessible name and description", () => {
    const vm = makeVM("over");
    render(<ConduitDiagram vm={vm} conductors={conductors} allowedArea={200} />);
    const svg = screen.getByRole("img");
    const ids = (svg.getAttribute("aria-labelledby") ?? "").split(" ");
    expect(ids).toHaveLength(2);
    const text = ids.map((id) => svg.querySelector(`[id="${id}"]`)?.textContent).join(" ");
    expect(text).toContain(vm.title);
    expect(text).toContain(vm.description);
    expect(text).toContain("over the limit");
  });

  it("says how many circles the drawing holds when the count is too high to draw cleanly", () => {
    const many: ConduitConductor[] = [{ key: "a", label: "A", count: 100, area: 10 }];
    render(<ConduitDiagram vm={makeVM("within")} conductors={many} allowedArea={200} />);
    const drawn = screen.getAllByTestId("conductor-circle").length;
    expect(drawn).toBeLessThan(100);
    expect(screen.getByTestId("conduit-drawn-count").textContent).toBe(
      `The drawing fits ${drawn} conductors. The total is 100.`,
    );
  });

  it("shows no count note when every conductor is drawn", () => {
    render(<ConduitDiagram vm={makeVM("within")} conductors={conductors} allowedArea={200} />);
    expect(screen.queryByTestId("conduit-drawn-count")).toBeNull();
  });
});
