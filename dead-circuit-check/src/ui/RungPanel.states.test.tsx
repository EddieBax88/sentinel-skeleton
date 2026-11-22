import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { FIXED } from "../copy/strings";
import type { CalcResult } from "../logic/calc/result";
import type { DiagramKind } from "../logic/diagramModel";
import { buildRungModel } from "../logic/rungModel";
import type { TrailRow } from "../logic/trailSets";
import { okResultOf } from "../../test/support/rungArbitraries";
import { RungPanel } from "./RungPanel";

// Validates: Requirements 2.2, 2.5, 12.2 (D01)
// Each state of the rung for each Calculator kind: word, data-state, badge mark, drawing, Light, Meter.

afterEach(cleanup);

const rows: readonly TrailRow[] = [
  { kind: "keyword", answer: "Fixture keyword" },
  { kind: "step", level: "chapter", answer: "Fixture chapter" },
  { kind: "step", level: "section", answer: "Fixture section" },
];
const numbers = { needed: 29.25, totalArea: 0.1197, tableCurrent: 15.2, minAmpacity: 19, allowedBreaker: 40 };
const invalid: CalcResult = { kind: "invalid", message: "Check the inputs." };

const WORD = { closed: FIXED.contactClosed, open: FIXED.contactOpen, fault: FIXED.contactFault, unpowered: FIXED.contactNoPower } as const;

type Case = { name: string; kind: DiagramKind; result: CalcResult };
const ok = (kind: DiagramKind, ...s: Array<"within" | "over" | null>): CalcResult =>
  okResultOf(kind, s, numbers, { overall: null, usedKeys: {} });

const CASES: Case[] = [
  { name: "box fill pass", kind: "box", result: ok("box", "within") },
  { name: "box fill fail", kind: "box", result: ok("box", "over") },
  { name: "box fill no result", kind: "box", result: invalid },
  { name: "conduit fill pass", kind: "conduit", result: ok("conduit", "within") },
  { name: "conduit fill fail", kind: "conduit", result: ok("conduit", "over") },
  { name: "conduit fill no result", kind: "conduit", result: invalid },
  { name: "motor pass", kind: "motor", result: ok("motor", "within", "within") },
  { name: "motor fail at the breaker", kind: "motor", result: ok("motor", "within", "over") },
  { name: "motor no power after a conductor fault", kind: "motor", result: ok("motor", "over", "within") },
  { name: "motor no chosen size", kind: "motor", result: ok("motor", null, null) },
  { name: "motor no result", kind: "motor", result: invalid },
];

describe.each(CASES)("RungPanel: $name", ({ kind, result }) => {
  it("draws every contact with its word, state, mark, and drawing", () => {
    const model = buildRungModel({ kind, rows, result });
    const { container } = render(<RungPanel model={model} sweepId={null} />);
    const items = Array.from(container.querySelectorAll("li.tr-step"));
    expect(items.length).toBe(model.contacts.length);
    model.contacts.forEach((c, i) => {
      const li = items[i] as Element;
      expect(li.getAttribute("data-state")).toBe(c.state);
      expect(li.getAttribute("data-n")).toBe(String(i + 1));
      expect(li.querySelector(".tr-badge")?.textContent).toBe(WORD[c.state]);
      expect(li.querySelector(".tr-mark")?.getAttribute("data-mark")).toBe(c.state);
      expect(li.querySelector(".tr-contact")?.getAttribute("data-shape")).toBe(c.state);
      const spans = Array.from(li.querySelectorAll(":scope > span:not(.tr-badge)")).map((s) => s.textContent);
      expect(spans).toEqual([c.label, c.pick]);
    });
  });

  it("shows the Light label and unlit word, and the Meter text", () => {
    const model = buildRungModel({ kind, rows, result });
    const { container } = render(<RungPanel model={model} sweepId={null} />);
    expect(container.querySelector(".tr-light-label")?.textContent).toBe(FIXED.lightLabel);
    expect(container.querySelector(".tr-light")?.getAttribute("data-lit")).toBe(String(model.lit));
    const word = container.querySelector(".tr-light-word");
    if (model.lit) expect(word).toBeNull();
    else expect(word?.textContent).toBe(model.unlitWord);
    const meter = container.querySelector(".tr-meter");
    expect(meter?.textContent).toBe(model.meter.stateWord === undefined ? model.meter.reading : `${model.meter.reading} ${model.meter.stateWord}`);
    expect(meter?.getAttribute("data-pending")).toBe("false");
  });
});

describe("RungPanel words", () => {
  it("writes the fault word with U+2014 and all four state words differ", () => {
    expect(FIXED.contactFault).toBe("Open \u2014 fault");
    expect(new Set(Object.values(WORD)).size).toBe(Object.keys(WORD).length);
  });

  it("shows the fault word in the Fault_Contact badge", () => {
    const model = buildRungModel({ kind: "box", rows, result: ok("box", "over") });
    const { container } = render(<RungPanel model={model} sweepId={null} />);
    const badges = Array.from(container.querySelectorAll(".tr-badge")).map((b) => b.textContent);
    expect(badges[badges.length - 1]).toBe("Open \u2014 fault");
  });
});
