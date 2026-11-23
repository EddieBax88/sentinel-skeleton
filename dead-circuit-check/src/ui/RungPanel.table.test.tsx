import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { fixtures } from "../../test/support/arbitraries";
import { okResultOf } from "../../test/support/rungArbitraries";
import { TABLE, kindsOf } from "../../test/support/rungTable";
import { buildMotor } from "../logic/calc/motor";
import type { CalcResult } from "../logic/calc/result";
import { buildRungModel } from "../logic/rungModel";
import type { TrailRow } from "../logic/trailSets";
import { RungPanel } from "./RungPanel";

// Validates: Requirements 1.14, 12.2 (D02)
// Each row of the table of Requirement 1 criterion 14, drawn, and the motor with no chosen size.

afterEach(cleanup);

const rows: readonly TrailRow[] = [
  { kind: "keyword", answer: "Fixture keyword" },
  { kind: "step", level: "article", answer: "Fixture article" },
];
const numbers = { needed: 29.25, totalArea: 0.1197, tableCurrent: 15.2, minAmpacity: 19, allowedBreaker: 40 };

describe("RungPanel on the table of Requirement 1 criterion 14", () => {
  for (const row of TABLE) {
    for (const kind of kindsOf(row.group)) {
      it(`${kind}: ${JSON.stringify(row.input)}`, () => {
        const result: CalcResult =
          row.input === "none"
            ? { kind: "invalid", message: "Check the inputs." }
            : okResultOf(kind, row.input, numbers, { overall: null, usedKeys: {} });
        const { container } = render(<RungPanel model={buildRungModel({ kind, rows, result })} sweepId={null} />);
        const checks = Array.from(container.querySelectorAll("li.tr-step")).slice(rows.length);
        expect(checks.map((li) => li.getAttribute("data-state"))).toEqual(row.states);
        expect(container.querySelector(".tr-light")?.getAttribute("data-lit")).toBe(String(row.lit));
        expect(container.querySelector(".tr-light-word")?.textContent ?? "").toBe(row.word);
        const meter = container.querySelector(".tr-meter")?.textContent ?? "";
        if (row.meter === undefined) expect(meter.endsWith(" ")).toBe(false);
        else expect(meter.endsWith(row.meter)).toBe(true);
        if (row.input === "none") expect(meter).toBe("--");
      });
    }
  }

  it("draws the motor with no chosen size: first Check Open, second No power, picks kept", () => {
    const plugin = buildMotor(fixtures.motor);
    const preset = Object.values(fixtures.motor.presets)[0];
    if (!preset) throw new Error("the fixture holds a Preset");
    const result = plugin.calculate({ motor: preset.motor, voltage: preset.voltage, phase: preset.phase, nameplate: "", chosenConductor: "", chosenBreaker: "" });
    expect(result.kind).toBe("ok");
    const { container } = render(<RungPanel model={buildRungModel({ kind: "motor", rows, result })} sweepId={null} />);
    const checks = Array.from(container.querySelectorAll("li.tr-step")).slice(rows.length);
    expect(checks.map((li) => li.getAttribute("data-state"))).toEqual(["open", "unpowered"]);
    for (const li of checks) expect(li.querySelectorAll(":scope > span:not(.tr-badge)")[1]?.textContent).not.toBe("--");
    expect(container.querySelector(".tr-light-word")?.textContent).toBe("No result yet");
  });
});
