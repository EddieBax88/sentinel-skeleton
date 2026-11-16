import { describe, expect, it } from "vitest";
import { fillShareOf, motorNotes, toDiagramVM, type CalcOk } from "./diagramModel";

function ok(partial: Partial<CalcOk>): CalcOk {
  return {
    kind: "ok",
    calcId: "x",
    overall: null,
    parts: [],
    numbers: {},
    usedKeys: {},
    candidates: {},
    ...partial,
  };
}

describe("diagram model examples", () => {
  it("shows overflow text for an over-limit box", () => {
    const vm = toDiagramVM(
      ok({
        overall: "over",
        parts: [{ id: "fill", label: "Box fill", status: "over" }],
        numbers: { needed: 30, boxVolume: 20, remaining: -10 },
      }),
      { kind: "box", calcLabel: "Box fill" },
    );
    expect(vm.parts[0].state).toBe("over");
    expect(vm.parts[0].marker).toBe("hatch");
    expect(vm.overflowText).toBe("Over by 10 cu in.");
    expect(vm.fillShare).toBe(1);
    expect(vm.description).toContain("Over by 10 cu in.");
  });

  it("has no overflow text for a within-limit box", () => {
    const vm = toDiagramVM(
      ok({
        parts: [{ id: "fill", label: "Box fill", status: "within" }],
        numbers: { needed: 10, boxVolume: 20 },
      }),
      { kind: "box", calcLabel: "Box fill" },
    );
    expect(vm.overflowText).toBeUndefined();
    expect(vm.fillShare).toBe(0.5);
    expect(vm.parts[0].marker).toBe("check");
  });

  it("treats capacity at or below 0 as a full share", () => {
    expect(fillShareOf(5, 0)).toBe(1);
    expect(fillShareOf(5, -3)).toBe(1);
    expect(fillShareOf(0, 0)).toBe(1);
    expect(fillShareOf(-1, 10)).toBe(0);
  });

  it("turns motor parts over independently", () => {
    const view = { kind: "motor" as const, calcLabel: "Motor branch circuit" };
    const mk = (c: "within" | "over", b: "within" | "over") =>
      toDiagramVM(
        ok({
          parts: [
            { id: "conductors", label: "Conductors", status: c },
            { id: "breaker", label: "Breaker", status: b },
          ],
          numbers: { tableCurrent: 28 },
        }),
        view,
      );
    const a = mk("over", "within");
    expect(a.parts.map((p) => p.state)).toEqual(["idle", "over", "within"]);
    const b = mk("within", "over");
    expect(b.parts.map((p) => p.state)).toEqual(["idle", "within", "over"]);
    expect(a.parts[0].id).toBe("motor");
  });

  it("keeps motor parts idle when nothing is chosen", () => {
    const vm = toDiagramVM(ok({ parts: [] }), { kind: "motor", calcLabel: "Motor" });
    expect(vm.parts.map((p) => p.state)).toEqual(["idle", "idle", "idle"]);
  });

  it("returns standing note data with and without a nameplate", () => {
    const note = { text: "Table current sizes the circuit.", citations: ["FICTIONAL fixture rule MO-2"] };
    const expl = { text: "Why.", citations: ["FICTIONAL fixture rule MO-3"] };
    const ds = { standingNote: note, breakerExplanation: expl };
    const without = motorNotes(ds, null);
    expect(without.showNameplatePanel).toBe(false);
    expect(without.standingNote).toBe(note);
    expect(without.breakerExplanation).toBe(expl);
    const withNp = motorNotes(ds, 24);
    expect(withNp.showNameplatePanel).toBe(true);
    expect(withNp.standingNote).toBe(note);
    expect(motorNotes({}, undefined).standingNote).toBeNull();
  });
});
