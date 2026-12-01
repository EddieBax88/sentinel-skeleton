import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { CalcOk } from "../../logic/diagramModel";
import { BoxDiagram } from "./BoxDiagram";

function fixture(status: "within" | "over"): CalcOk {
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

function renderBox(status: "within" | "over") {
  return render(<BoxDiagram result={fixture(status)} calcLabel="Test box" />);
}

describe("BoxDiagram", () => {
  it("over: red classes, text label, hatch, icon, overflow text", () => {
    const { container, getByTestId, getByText } = renderBox("over");
    expect(container.querySelector("svg")).toHaveAttribute("data-state", "over");
    expect(getByTestId("box-outline").getAttribute("class")).toContain("stroke-over");
    expect(getByText("Over the limit")).toBeInTheDocument();
    expect(getByTestId("box-hatch")).toBeInTheDocument();
    expect(getByTestId("box-over-marker").querySelector("path")).not.toBeNull();
    expect(getByTestId("box-overflow")).toBeInTheDocument();
    expect(container.querySelector("pattern")).not.toBeNull();
  });

  it("within: no red classes, no over text, hatch, icon or overflow", () => {
    const { container, queryByTestId, queryByText, getByText } = renderBox("within");
    expect(container.querySelector("svg")).toHaveAttribute("data-state", "ok");
    expect(getByText("Within the limit")).toBeInTheDocument();
    expect(queryByText("Over the limit")).toBeNull();
    expect(queryByTestId("box-hatch")).toBeNull();
    expect(queryByTestId("box-over-marker")).toBeNull();
    expect(queryByTestId("box-overflow")).toBeNull();
    const redOutsideDefs = [...container.querySelectorAll('[class*="over"]')].filter((el) => !el.closest("defs"));
    expect(redOutsideDefs).toHaveLength(0);
    expect(queryByTestId("box-outline")?.getAttribute("class")).not.toContain("stroke-over");
  });

  it("uses only token classes, so one markup serves both themes", () => {
    const { container } = renderBox("over");
    expect(container.innerHTML).not.toMatch(/(?:fill|stroke)="(?:#|rgb|oklch|hsl)/);
  });

  it("has an accessible name and description", () => {
    const { container } = renderBox("over");
    const svg = container.querySelector("svg")!;
    expect(svg).toHaveAttribute("role", "img");
    const [titleId, descId] = svg.getAttribute("aria-labelledby")!.split(" ");
    expect(container.querySelector(`[id="${titleId}"]`)!.textContent).toBeTruthy();
    const desc = container.querySelector(`[id="${descId}"]`)!.textContent!;
    expect(desc.toLowerCase()).toContain("over");
  });

  it("makes no external image request", () => {
    const { container } = renderBox("over");
    expect(container.querySelector("image, img, foreignObject")).toBeNull();
    expect(container.innerHTML).not.toMatch(/https?:\/\//);
    expect(container.innerHTML).not.toMatch(/url\((?!#)/);
  });

  it("shows cu in. on each category line, formatted like the result list", () => {
    const { container } = render(
      <BoxDiagram
        result={{ ...fixture("within"), breakdown: { conductors: 1.0500000000000007, clamps: 0, devices: 20.875, grounds: 19 } }}
        calcLabel="Test box"
      />,
    );
    const lines = Array.from(container.querySelectorAll("[data-legend] text")).map((t) => t.textContent);
    expect(lines).toEqual([
      "Conductors: 1.05 cu in.",
      "Clamps: 0 cu in.",
      "Devices: 20.875 cu in.",
      "Grounds: 19 cu in.",
    ]);
    // Each line stays inside the 360-wide drawing.
    for (const t of Array.from(container.querySelectorAll("[data-legend] text"))) {
      const width = (t.textContent ?? "").length * 11 * 0.6;
      expect(Number(t.getAttribute("x")) + width).toBeLessThanOrEqual(360);
    }
  });

  // Founder change of Dec 1, 2026 (item 15): the box volume and the room left, and live bands within the limit.
  it("within: live bands and swatches, a level line, and the box volume and room left", () => {
    const base = fixture("within");
    const { container, getByTestId } = render(
      <BoxDiagram result={{ ...base, numbers: { needed: 29.25, boxVolume: 30.3, remaining: 1.05 } }} calcLabel="Test box" />,
    );
    const bands = Array.from(container.querySelectorAll("[data-band]"));
    expect(bands.length).toBeGreaterThan(0);
    for (const b of bands) expect(b.getAttribute("class")).toBe("fill-live");
    for (const r of Array.from(container.querySelectorAll("[data-legend] rect"))) {
      expect(r.getAttribute("class")).toBe("fill-live stroke-ink");
    }
    expect(getByTestId("box-level")).toBeInTheDocument();
    const keys = Array.from(container.querySelectorAll("[data-key-line]"));
    expect(keys.map((t) => t.textContent)).toEqual(["Box volume: 30.3 cu in.", "Room left: 1.05 cu in."]);
    for (const t of keys) {
      const width = (t.textContent ?? "").length * 11 * 0.6;
      expect(Number(t.getAttribute("x")) + width).toBeLessThanOrEqual(360);
    }
  });

  it("over: ink bands, the box volume only, and no level line", () => {
    const base = fixture("over");
    const { container, queryByTestId } = render(
      <BoxDiagram result={{ ...base, numbers: { needed: 33.75, boxVolume: 21, remaining: 0 } }} calcLabel="Test box" />,
    );
    for (const b of Array.from(container.querySelectorAll("[data-band]"))) expect(b.getAttribute("class")).toBe("fill-ink");
    const keys = Array.from(container.querySelectorAll("[data-key-line]"));
    expect(keys.map((t) => t.textContent)).toEqual(["Box volume: 21 cu in."]);
    expect(queryByTestId("box-level")).toBeNull();
  });

  it("draws no key line when the result has no box volume", () => {
    const { container } = renderBox("within");
    expect(container.querySelectorAll("[data-key-line]")).toHaveLength(0);
  });
});
