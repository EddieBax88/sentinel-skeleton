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
    // Each line of an entry (its label, then its number) stays inside the 360-wide drawing.
    for (const span of Array.from(container.querySelectorAll("[data-legend] tspan"))) {
      const width = (span.textContent ?? "").trim().length * 11 * 0.6;
      expect(Number(span.getAttribute("x")) + width).toBeLessThanOrEqual(360);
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
    // The key lines are right-aligned at the limit, so the text runs left from x.
    for (const t of keys) {
      const width = (t.textContent ?? "").length * 11 * 0.6;
      const x = Number(t.getAttribute("x"));
      const [left, right] = t.getAttribute("text-anchor") === "end" ? [x - width, x] : [x, x + width];
      expect(left).toBeGreaterThanOrEqual(0);
      expect(right).toBeLessThanOrEqual(360);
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

  // Founder change of Dec 2, 2026: the box fill picture is a fill meter.
  describe("fill meter", () => {
    const within = (numbers: Record<string, number>, breakdown = { conductors: 6, clamps: 1, devices: 2, grounds: 1 }) =>
      render(<BoxDiagram result={{ ...fixture("within"), numbers, breakdown }} calcLabel="Test box" />);

    const bandRects = (container: HTMLElement) =>
      Array.from(container.querySelectorAll<SVGRectElement>("rect[data-band]")).map((r) => ({
        key: r.getAttribute("data-band"),
        x: Number(r.getAttribute("x")),
        width: Number(r.getAttribute("width")),
        y: Number(r.getAttribute("y")),
        height: Number(r.getAttribute("height")),
      }));

    it("is one wide, short bar: a viewBox about 360 wide and at most 120 tall, filling the width it is given", () => {
      const { container } = within({ needed: 10, boxVolume: 20, remaining: 10 });
      const svg = container.querySelector("svg")!;
      const [, , w, h] = svg.getAttribute("viewBox")!.split(" ").map(Number);
      expect(w).toBeGreaterThanOrEqual(340);
      expect(w).toBeLessThanOrEqual(380);
      expect(h).toBeLessThanOrEqual(120);
      expect(svg.getAttribute("class")).toContain("w-full");
      expect(svg.getAttribute("class")).not.toMatch(/max-w/);
    });

    it("draws the four bands side by side, in order, from the left, and their total length follows the fill share", () => {
      const { container } = within({ needed: 10, boxVolume: 20, remaining: 10 });
      const rects = bandRects(container);
      expect(rects.map((r) => r.key)).toEqual(["conductors", "clamps", "devices", "grounds"]);
      for (let i = 1; i < rects.length; i++) {
        expect(rects[i]!.x).toBeCloseTo(rects[i - 1]!.x + rects[i - 1]!.width, 6);
        expect(rects[i]!.y).toBe(rects[0]!.y);
        expect(rects[i]!.height).toBe(rects[0]!.height);
      }
      const limit = Number(container.querySelector("[data-testid='box-limit']")!.getAttribute("x1"));
      const start = rects[0]!.x;
      const length = rects.reduce((sum, r) => sum + r.width, 0);
      expect(length / (limit - start)).toBeCloseTo(0.5, 6);
      // A divider sits between each pair of drawn bands.
      expect(container.querySelectorAll("[data-divider]")).toHaveLength(3);
    });

    it("steps the tones clearly from the first band to the last", () => {
      const { container } = within({ needed: 10, boxVolume: 20, remaining: 10 });
      const tones = Array.from(container.querySelectorAll("rect[data-band]")).map((r) => Number(r.getAttribute("fill-opacity")));
      for (let i = 1; i < tones.length; i++) expect(tones[i - 1]! - tones[i]!).toBeGreaterThanOrEqual(0.2);
    });

    it("ends the bar with a bold limit line and puts room left before it, within the limit", () => {
      const { container, getByTestId } = within({ needed: 10, boxVolume: 20, remaining: 10 });
      const line = getByTestId("box-limit");
      expect(Number(line.getAttribute("stroke-width"))).toBeGreaterThanOrEqual(4);
      const limit = Number(line.getAttribute("x1"));
      const [volume, room] = Array.from(container.querySelectorAll("[data-key-line]"));
      expect(volume!.textContent).toBe("Box volume: 20 cu in.");
      expect(room!.textContent).toBe("Room left: 10 cu in.");
      expect(Number(volume!.getAttribute("x"))).toBe(limit);
      expect(Number(room!.getAttribute("x"))).toBe(limit);
    });

    it("over the limit: the fill reaches the limit and an overflow stretch with a dashed outline follows it", () => {
      const base = fixture("over");
      const { container, getByTestId } = render(
        <BoxDiagram result={{ ...base, numbers: { needed: 33.75, boxVolume: 21, remaining: 0 } }} calcLabel="Test box" />,
      );
      const limit = Number(getByTestId("box-limit").getAttribute("x1"));
      const rects = bandRects(container);
      const fillEnd = Math.max(...rects.map((r) => r.x + r.width));
      expect(fillEnd).toBeCloseTo(limit, 6);
      const overflow = getByTestId("box-overflow").querySelector("rect")!;
      expect(Number(overflow.getAttribute("x"))).toBe(limit);
      expect(Number(overflow.getAttribute("width"))).toBeGreaterThan(0);
      expect(overflow.getAttribute("fill")).toMatch(/^url\(#/);
      expect(overflow.getAttribute("stroke-dasharray")).toBeTruthy();
      expect(getByTestId("box-outline").getAttribute("stroke-dasharray")).toBeTruthy();
      expect(getByTestId("box-overflow").textContent).toContain("Over by");
    });

    it("keeps an entry at 0 in the legend, dimmed, with its swatch, label, and number", () => {
      const { container } = within({ needed: 10, boxVolume: 20, remaining: 10 }, { conductors: 6, clamps: 0, devices: 2, grounds: 1 });
      const clamps = container.querySelector("[data-legend='clamps']")!;
      expect(clamps.hasAttribute("data-dim")).toBe(true);
      expect(clamps.querySelector("rect")).not.toBeNull();
      expect(clamps.textContent).toBe("Clamps: 0 cu in.");
      expect(container.querySelector("[data-legend='conductors']")!.hasAttribute("data-dim")).toBe(false);
      expect(container.querySelectorAll("rect[data-band='clamps']")).toHaveLength(0);
    });

    it("sets no text smaller than 12 units", () => {
      for (const status of ["within", "over"] as const) {
        const { container } = renderBox(status);
        for (const t of Array.from(container.querySelectorAll("text"))) {
          expect(Number(t.getAttribute("font-size")), t.textContent ?? "").toBeGreaterThanOrEqual(12);
        }
      }
    });
  });
});
