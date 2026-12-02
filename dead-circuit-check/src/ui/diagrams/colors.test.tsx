import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { CalcOk, DiagramVM, PartVM } from "../../logic/diagramModel";
import { BoxDiagram } from "./BoxDiagram";
import { ConduitDiagram } from "./ConduitDiagram";
import { MotorDiagram } from "./MotorDiagram";

// Validates: Requirements 4.1, 4.10 (D31)

afterEach(cleanup);

const REMOVED = /(?:^|[\s"'])(?:fill|stroke|bg|text|border)-(?:ok|motif|motif-warm|surface)(?=$|[\s"'])/;

function classesOf(container: HTMLElement): string {
  // The hatch pattern definition is always present, so it is not a drawn mark.
  return Array.from(container.querySelectorAll("[class]"))
    .filter((el) => el.closest("pattern") === null)
    .map((el) => el.getAttribute("class") ?? "")
    .join(" ");
}

function part(id: string, label: string, state: "over" | "within"): PartVM {
  return {
    id,
    label,
    state,
    stateText: state === "over" ? "Over the limit" : "Within the limit",
    marker: state === "over" ? "hatch" : "check",
  };
}

function vmOf(kind: DiagramVM["kind"], parts: PartVM[]): DiagramVM {
  return { kind, parts, title: "Diagram", description: "Diagram description" };
}

function boxResult(status: "within" | "over"): CalcOk {
  const over = status === "over";
  return {
    kind: "ok",
    calcId: "box-fill",
    overall: status,
    parts: [{ id: "fill", label: "Box fill", status }],
    numbers: over ? { needed: 30, capacity: 20 } : { needed: 10, capacity: 20 },
    usedKeys: {},
    breakdown: over
      ? { conductors: 18, clamps: 4, devices: 6, grounds: 2 }
      : { conductors: 6, clamps: 1, devices: 2, grounds: 1 },
    candidates: {},
  };
}

const conductors = [
  { key: "a", label: "A", count: 3, area: 10 },
  { key: "b", label: "B", count: 2, area: 20 },
];

const motorIdle: PartVM = { id: "motor", label: "Motor", state: "idle", stateText: "", marker: "none" };
const motorVm = (c: "over" | "within", b: "over" | "within") =>
  vmOf("motor", [motorIdle, part("conductors", "Conductors", c), part("breaker", "Breaker", b)]);

describe("Diagram colors", () => {
  it("conduit within carries live classes and no over class", () => {
    const { container } = render(
      <ConduitDiagram vm={vmOf("conduit", [part("fill", "Conduit fill", "within")])} conductors={conductors} allowedArea={200} />,
    );
    const all = classesOf(container);
    expect(all).toMatch(/\b(?:fill|stroke)-live\b/);
    expect(all).not.toMatch(/\b(?:fill|stroke)-over\b/);
  });

  it("conduit over carries the over classes, the hatch, the icon, and the words", () => {
    const { container, getByTestId, getByText } = render(
      <ConduitDiagram vm={vmOf("conduit", [part("fill", "Conduit fill", "over")])} conductors={conductors} allowedArea={200} />,
    );
    expect(classesOf(container)).toMatch(/\bstroke-over\b/);
    expect(getByTestId("icon-over")).toBeTruthy();
    expect(getByText("Over the limit")).toBeTruthy();
  });

  it("motor within carries live classes, and over carries the over classes with icon and words", () => {
    const within = render(<MotorDiagram vm={motorVm("within", "within")} />);
    expect(classesOf(within.container)).toMatch(/\b(?:fill|stroke)-live\b/);
    expect(classesOf(within.container)).not.toMatch(/\b(?:fill|stroke)-over\b/);
    expect(within.getByTestId("conductors-block-icon-within")).toBeTruthy();
    cleanup();
    const over = render(<MotorDiagram vm={motorVm("over", "within")} />);
    expect(classesOf(over.container)).toMatch(/\b(?:fill|stroke)-over\b/);
    expect(over.getByTestId("conductors-block-icon-over")).toBeTruthy();
    expect(over.getByTestId("conductors-block").textContent).toContain("Too small");
  });

  it("box within has no over class; box over keeps the hatch, the outline, the icon, and the words", () => {
    const within = render(<BoxDiagram result={boxResult("within")} calcLabel="Test box" />);
    expect(classesOf(within.container)).not.toMatch(/\b(?:fill|stroke)-over\b/);
    cleanup();
    const over = render(<BoxDiagram result={boxResult("over")} calcLabel="Test box" />);
    expect(over.getByTestId("box-outline").getAttribute("class")).toContain("stroke-over");
    expect(over.getByTestId("box-hatch")).toBeTruthy();
    expect(over.getByTestId("box-over-marker")).toBeTruthy();
    expect(over.getByText("Over the limit")).toBeTruthy();
  });

  // Founder change of Dec 1, 2026 (item 15), decision D31: within the limit the bands are live, like every other within mark.
  it("box content bands use live within the limit and ink over it, never primary", () => {
    for (const [status, expected] of [["within", "fill-live"], ["over", "fill-ink"]] as const) {
      const { container } = render(<BoxDiagram result={boxResult(status)} calcLabel="Test box" />);
      const bands = container.querySelectorAll("[data-band]");
      expect(bands.length).toBeGreaterThan(0);
      for (const b of Array.from(bands)) {
        expect(b.getAttribute("class")).toBe(expected);
        expect(b.getAttribute("fill-opacity")).not.toBeNull();
      }
      expect(classesOf(container)).not.toMatch(/\b(?:fill|stroke)-primary\b/);
      cleanup();
    }
  });

  it("no Diagram class names a removed token", () => {
    const views = [
      render(<BoxDiagram result={boxResult("over")} calcLabel="Test box" />),
      render(<ConduitDiagram vm={vmOf("conduit", [part("fill", "Conduit fill", "over")])} conductors={conductors} allowedArea={200} />),
      render(<MotorDiagram vm={motorVm("over", "within")} />),
    ];
    for (const v of views) expect(classesOf(v.container)).not.toMatch(REMOVED);
  });
});
