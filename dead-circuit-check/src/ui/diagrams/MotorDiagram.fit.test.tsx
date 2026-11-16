// @vitest-environment jsdom
// The small text in each motor block must fit inside the block. The SVG scales by its viewBox,
// so the same check holds at desktop and phone width. Fictional fixtures only.

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { fictionalMotor } from "../../../test/fixtures/fictionalMotor";
import { buildMotor } from "../../logic/calc/motor";
import { toDiagramVM } from "../../logic/diagramModel";
import { MotorDiagram } from "./MotorDiagram";
import { wrapWords } from "./wrap";

afterEach(cleanup);

/** Rough width of bold sans text per character, as a share of the font size. */
const CHAR_WIDTH = 0.62;

const plugin = buildMotor(fictionalMotor);
const base = {
  motor: "fixture-motor-b",
  voltage: "fixture-volt-a",
  phase: "fixture-phase-a",
};

const cases = [
  {},
  { chosenConductor: "fixture-cond-2", chosenBreaker: "fixture-brk-5" },
  { chosenConductor: "fixture-cond-3", chosenBreaker: "fixture-brk-4" },
];

function vmFor(extra: Record<string, string>) {
  const r = plugin.calculate({ ...base, ...extra });
  if (r.kind !== "ok") throw new Error("expected ok");
  return toDiagramVM(r, { kind: "motor", calcLabel: fictionalMotor.calcLabel });
}

const num = (el: Element, name: string) => Number(el.getAttribute(name));

describe("MotorDiagram text fits its block", () => {
  it.each(cases)("keeps every line inside the box (%j)", (extra) => {
    const { container } = render(<MotorDiagram vm={vmFor(extra as Record<string, string>)} />);
    for (const id of ["motor-block", "conductors-block", "breaker-block"]) {
      const rect = container.querySelector(`[data-testid="${id}-box"]`) as SVGRectElement;
      const left = num(rect, "x");
      const right = left + num(rect, "width");

      const sized = container.querySelector(`[data-testid="${id}-sized-from"]`);
      if (sized) {
        const size = num(sized, "font-size");
        for (const span of Array.from(sized.querySelectorAll("tspan"))) {
          const half = ((span.textContent ?? "").trim().length * size * CHAR_WIDTH) / 2;
          const x = num(span, "x");
          expect(x - half).toBeGreaterThanOrEqual(left);
          expect(x + half).toBeLessThanOrEqual(right);
        }
      }

      const words = container.querySelector(`[data-testid="${id}-words"]`) as SVGTextElement;
      const group = words.parentElement as Element;
      const shift = Number(/translate\(([\d.-]+)/.exec(group.getAttribute("transform") ?? "")?.[1]);
      const size = num(words, "font-size");
      for (const span of Array.from(words.querySelectorAll("tspan"))) {
        const width = (span.textContent ?? "").trim().length * size * CHAR_WIDTH;
        expect(shift + num(span, "x") + width).toBeLessThanOrEqual(right);
      }
    }
  });

  it("scales with the viewBox instead of a fixed pixel width", () => {
    const { container } = render(<MotorDiagram vm={vmFor({})} />);
    const svg = container.querySelector("svg") as SVGSVGElement;
    expect(svg.getAttribute("viewBox")).toBeTruthy();
    expect(svg.getAttribute("width")).toBeNull();
    expect(svg.getAttribute("class")).toContain("w-full");
  });

  it("reads as plain words once the lines are joined", () => {
    const { container } = render(<MotorDiagram vm={vmFor(cases[1] as Record<string, string>)} />);
    expect(container.querySelector('[data-testid="conductors-block-words"]')?.textContent).toBe("Too small");
    expect(container.querySelector('[data-testid="breaker-block-words"]')?.textContent).toBe("Over the maximum");
  });
});

describe("MotorDiagram text backing", () => {
  it("puts a solid surface backing behind the text of every block, including a failing one", () => {
    const { container } = render(<MotorDiagram vm={vmFor(cases[1] as Record<string, string>)} />);
    for (const id of ["motor-block", "conductors-block", "breaker-block"]) {
      const box = container.querySelector(`[data-testid="${id}-box"]`) as Element;
      const backing = container.querySelector(`[data-testid="${id}-backing"]`) as Element;
      expect(backing.getAttribute("class")).toContain("fill-surface");
      // Backing sits inside the hatched outline and is drawn after it, so it covers the hatch.
      expect(num(backing, "x")).toBeGreaterThan(num(box, "x"));
      expect(num(backing, "x") + num(backing, "width")).toBeLessThan(num(box, "x") + num(box, "width"));
      expect(num(backing, "y") + num(backing, "height")).toBeLessThan(num(box, "y") + num(box, "height"));
      expect(box.compareDocumentPosition(backing) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      // Every line inside the block sits within the backing's vertical span.
      const group = box.parentElement as Element;
      for (const t of Array.from(group.querySelectorAll(":scope > text"))) {
        const y = num(t, "y");
        expect(y).toBeGreaterThan(num(backing, "y"));
        expect(y).toBeLessThan(num(backing, "y") + num(backing, "height"));
      }
    }
    const failing = container.querySelector('[data-testid="conductors-block-box"]') as Element;
    expect(failing.getAttribute("fill")).toContain("url(#");
  });
});

describe("wrapWords", () => {
  it("breaks at spaces and keeps a long word whole", () => {
    expect(wrapWords("Sized from table current", 14)).toEqual(["Sized from", "table current"]);
    expect(wrapWords("Within the maximum", 10)).toEqual(["Within the", "maximum"]);
    expect(wrapWords("Extraordinarily", 5)).toEqual(["Extraordinarily"]);
    expect(wrapWords("", 5)).toEqual([]);
  });
});
