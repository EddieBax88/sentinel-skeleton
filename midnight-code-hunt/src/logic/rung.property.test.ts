// Uses fictional fixtures only. Not real NEC content.
// Requirement 11 (trail-rung spec): property tests for the rung model.
import fc from "fast-check";
import { gradeTrail } from "@sentinel/skeleton-core";
import { describe, expect, it, vi } from "vitest";
import { arbChoices, gradePicks, walkTree } from "../../test/support/attempts";
import { arbDrill } from "../../test/support/arbitraries";
import { treeFromTrails } from "../../test/support/buildTree";
import { names } from "../../test/support/namesIndex";
import { methodOf } from "../model/methods";
import type { DrillRecord } from "../model/types";
import { viewFlow, optionsAt, treeFor } from "./stepEngine";
import { buildRungModel, type GradedRow } from "./rung";
import type { ResultModel, ResultRow, Verdict } from "./grading";

vi.mock("@sentinel/skeleton-core", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@sentinel/skeleton-core")>();
  return { ...mod, gradeTrail: vi.fn(mod.gradeTrail) };
});

const RUNS = { numRuns: 150 };

const labelOf = (row: GradedRow): string => (row.kind === "keyword" ? "K" : `${row.kind}:${row.level}`);

// ---- synthetic graded results ------------------------------------------------------------

const verdict = fc.constantFrom<Verdict>("correct", "incorrect", "unanswered");
const level = fc.constantFrom("chapter", "article", "part", "section", "table" as const) as fc.Arbitrary<
  "chapter" | "article" | "part" | "section" | "table"
>;
const text = fc.stringMatching(/^[a-z]{1,8}$/);

const gradedRow: fc.Arbitrary<GradedRow> = fc.oneof(
  fc.record({ kind: fc.constant("keyword" as const), verdict, pickText: fc.option(text, { nil: undefined }) }).map(
    (r): GradedRow => (r.pickText === undefined ? { kind: "keyword", verdict: r.verdict } : { kind: "keyword", verdict: r.verdict, pickText: r.pickText }),
  ),
  fc
    .record({
      level,
      verdict,
      synthetic: fc.boolean(),
      pickText: fc.option(text, { nil: undefined }),
      forkSentence: fc.option(text, { nil: undefined }),
    })
    .map((r): GradedRow => {
      const row: GradedRow = { kind: "step", level: r.level, verdict: r.verdict, synthetic: r.synthetic };
      if (r.pickText !== undefined) (row as { pickText?: string }).pickText = r.pickText;
      if (r.forkSentence !== undefined) (row as { forkSentence?: string }).forkSentence = r.forkSentence;
      return row;
    }),
  fc.record({ kind: fc.constant("extra" as const), level, pickText: text, verdict: fc.constant("incorrect" as const) }),
);

const rowLine: ResultRow = { kind: "row-line", tableWalk: { column: "c", row: "r", value: "v" } };

function modelOf(rows: readonly ResultRow[]): ResultModel {
  const graded = rows.filter((r) => r.kind !== "row-line") as GradedRow[];
  const correct = graded.length > 0 && graded.every((r) => r.verdict === "correct");
  return {
    overall: correct ? "correct" : "incorrect",
    rows,
    matched: correct,
    matchedMovedFrom: false,
    verdictsAgainst: "2026",
    timeUp: false,
    elapsedSeconds: 5,
    answer: "a",
    citation: "c",
    hint: "h",
  };
}

/** Graded rows (some trails made all correct), with an optional row line at any place. */
const arbModel: fc.Arbitrary<ResultModel> = fc
  .tuple(
    fc.array(gradedRow, { maxLength: 8 }),
    fc.boolean(),
    fc.option(fc.nat(10), { nil: undefined }),
  )
  .map(([rows, allCorrect, linePos]) => {
    const fixed: ResultRow[] = allCorrect ? rows.map((r) => (r.kind === "extra" ? r : { ...r, verdict: "correct" as const })) : [...rows];
    const withoutExtras = allCorrect ? fixed.filter((r) => r.kind !== "extra") : fixed;
    if (linePos !== undefined) withoutExtras.splice(Math.min(linePos, withoutExtras.length), 0, rowLine);
    return modelOf(withoutExtras);
  });

const gradedOf = (m: ResultModel): GradedRow[] => m.rows.filter((r): r is GradedRow => r.kind !== "row-line");

describe("ML-P1: the light is lit if and only if every contact is closed", () => {
  it("holds for any non-empty graded trail, and an empty trail never lights it", () => {
    const seen = { lit: 0, unlit: 0, empty: 0 };
    fc.assert(
      fc.property(arbModel, (m) => {
        const rung = buildRungModel(m, labelOf);
        if (gradedOf(m).length === 0) {
          seen.empty += 1;
          expect(rung.lit).toBe(false);
          expect(rung.contacts).toHaveLength(0);
          return;
        }
        seen[rung.lit ? "lit" : "unlit"] += 1;
        expect(rung.lit).toBe(rung.contacts.every((c) => c.state === "closed"));
      }),
      RUNS,
    );
    expect(seen.lit).toBeGreaterThan(0);
    expect(seen.unlit).toBeGreaterThan(0);
    expect(seen.empty).toBeGreaterThan(0);
  });
});

describe("ML-P2: at most one fault, and a fault if and only if the light is unlit", () => {
  it("holds for any graded trail", () => {
    fc.assert(
      fc.property(arbModel, (m) => {
        const rung = buildRungModel(m, labelOf);
        const faults = rung.contacts.filter((c) => c.state === "fault");
        expect(faults.length).toBeLessThanOrEqual(1);
        if (rung.contacts.length > 0) expect(faults.length === 1).toBe(!rung.lit);
        expect(rung.fault === undefined).toBe(faults.length === 0);
        if (rung.fault !== undefined) expect(rung.contacts[rung.fault.position - 1]!.state).toBe("fault");
      }),
      RUNS,
    );
  });
});

describe("ML-P3: closed before the fault, no power after it", () => {
  it("holds whatever the verdicts of the later rows", () => {
    fc.assert(
      fc.property(arbModel, (m) => {
        const rung = buildRungModel(m, labelOf);
        const at = rung.contacts.findIndex((c) => c.state === "fault");
        if (at < 0) return;
        rung.contacts.forEach((c, i) => {
          if (i < at) expect(c.state).toBe("closed");
          if (i > at) expect(c.state).toBe("unpowered");
        });
      }),
      RUNS,
    );
  });
});

describe("ML-P4: the contacts are the graded rows, the row line excluded", () => {
  it("keeps the number, the order, and each label, pick, position, and fork sentence", () => {
    fc.assert(
      fc.property(arbModel, (m) => {
        const rung = buildRungModel(m, labelOf);
        const graded = gradedOf(m);
        expect(rung.contacts).toHaveLength(graded.length);
        graded.forEach((row, i) => {
          const c = rung.contacts[i]!;
          expect(c.position).toBe(i + 1);
          expect(c.stepLabel).toBe(labelOf(row));
          expect(c.pickText).toBe(row.pickText);
          expect(c.forkSentence).toBe(row.kind === "step" ? row.forkSentence : undefined);
        });
      }),
      RUNS,
    );
  });
});

describe("ML-P5: determinism, and the input is left alone", () => {
  it("returns equal results for the same input and does not change it", () => {
    fc.assert(
      fc.property(arbModel, (m) => {
        const copy = structuredClone(m);
        const first = buildRungModel(m, labelOf);
        const second = buildRungModel(m, labelOf);
        expect(second).toEqual(first);
        expect(m).toEqual(copy);
      }),
      RUNS,
    );
  });

  it("holds with drill data too", () => {
    fc.assert(
      fc.property(arbDrill, arbChoices, (drill, choices) => {
        const picks = walkTree(drill, "toc", choices);
        const m = gradePicks(drill, "toc", picks);
        const context = { drill, method: "toc" as const, names, picks };
        const copy = structuredClone(m);
        const picksCopy = [...picks];
        expect(buildRungModel(m, labelOf, context)).toEqual(buildRungModel(m, labelOf, context));
        expect(m).toEqual(copy);
        expect(picks).toEqual(picksCopy);
      }),
      RUNS,
    );
  });
});

describe("ML-P6: no grader is called and no grading field changes", () => {
  it("calls gradeTrail zero times and leaves the graded result equal to a copy", () => {
    fc.assert(
      fc.property(arbDrill, arbChoices, (drill, choices) => {
        const picks = walkTree(drill, "toc", choices);
        const m = gradePicks(drill, "toc", picks);
        const before = structuredClone(m);
        vi.mocked(gradeTrail).mockClear();
        buildRungModel(m, labelOf, { drill, method: "toc", names, picks });
        expect(vi.mocked(gradeTrail)).toHaveBeenCalledTimes(0);
        expect(m).toEqual(before);
        expect(m.overall).toBe(before.overall);
        expect(m.matched).toBe(before.matched);
        expect(m.matchedMovedFrom).toBe(before.matchedMovedFrom);
      }),
      RUNS,
    );
  });
});

describe("ML-P7: a result that matches the 2023 route", () => {
  const flat = (t: { keyword: string; legs: readonly (readonly { value: string }[])[] }): string[] => [
    t.keyword,
    ...t.legs.flat().map((s) => s.value),
  ];
  const norm = (v: string) => v.trim().toLowerCase();

  /** A drill whose 2023 route starts at the keyword of its first Table of Contents trail. */
  const arbMovedDrill = arbDrill
    .filter((d) => d.def.movedFrom !== undefined)
    .map((d): DrillRecord => {
      const toc = d.def.trails.filter((t) => methodOf(t) === "toc");
      const moved = { ...d.def.movedFrom!, keyword: toc[0]!.keyword };
      return {
        ...d,
        def: { ...d.def, movedFrom: moved },
        trees: { ...d.trees, toc: treeFromTrails(toc, moved, [], undefined) },
      };
    });

  it("leaves the light unlit and puts the fault where the picked route leaves the 2026 route", () => {
    let checked = 0;
    fc.assert(
      fc.property(arbMovedDrill, (drill) => {
        const moved = drill.def.movedFrom!;
        const route = flat(moved);
        const m = gradePicks(drill, "toc", route);
        fc.pre(m.matchedMovedFrom);
        checked += 1;
        const rung = buildRungModel(m, labelOf, { drill, method: "toc", names, picks: route });
        // Independent oracle: the first prefix of the picked route that no 2026 trail of the
        // same keyword starts with.
        const current = drill.def.trails.filter((t) => norm(t.keyword) === norm(moved.keyword)).map(flat);
        let at = route.findIndex(
          (_, i) => !current.some((good) => route.slice(0, i + 1).every((v, j) => good[j] !== undefined && norm(good[j]!) === norm(v))),
        );
        if (at < 0) at = gradedOf(m).length - 1;
        expect(rung.lit).toBe(false);
        expect(rung.fault?.position).toBe(at + 1);
        rung.contacts.forEach((c, i) => {
          if (i < at) expect(c.state).toBe("closed");
          else if (i === at) expect(c.state).toBe("fault");
          else expect(c.state).toBe("unpowered");
        });
      }),
      { numRuns: 150 },
    );
    expect(checked).toBeGreaterThan(0);
  });
});

describe("ML-P8: the right pick", () => {
  it("is present if and only if exactly one correct option is offered at the fault, and matches the step flow", () => {
    const seen = { present: 0, absentWithFault: 0 };
    fc.assert(
      fc.property(arbDrill, arbChoices, (drill, choices) => {
        const picks = walkTree(drill, "toc", choices);
        const m = gradePicks(drill, "toc", picks);
        const rung = buildRungModel(m, labelOf, { drill, method: "toc", names, picks });
        if (rung.fault === undefined) {
          expect(rung.rightPick).toBeUndefined();
          return;
        }
        const row = gradedOf(m)[rung.fault.position - 1]!;
        // Oracle: the fault sits at the first pick whose node is not on the correct route,
        // or at the next click when every pick so far is right.
        const tree = treeFor(drill, "toc");
        let depth = picks.length;
        for (let i = 0; i < picks.length; i += 1) {
          const options = optionsAt(tree, picks.slice(0, i), i)!;
          const node = options.find((o) => o.value.trim().toLowerCase() === picks[i]!.trim().toLowerCase())!;
          if (node.role !== "correct") {
            depth = i;
            break;
          }
        }
        const options = optionsAt(tree, picks.slice(0, depth), depth);
        const correct = (options ?? []).filter((o) => o.role === "correct");
        const expectPick =
          options !== undefined &&
          correct.length === 1 &&
          (row.kind === "keyword" || (row.kind === "step" && !row.synthetic)) &&
          !m.matchedMovedFrom;
        if (m.matchedMovedFrom) return; // the fault of a moved result is checked by ML-P7
        expect(rung.rightPick !== undefined).toBe(expectPick);
        if (rung.rightPick !== undefined) seen.present += 1;
        else seen.absentWithFault += 1;
        if (rung.rightPick !== undefined) {
          const flow = viewFlow(tree, picks.slice(0, depth), names);
          const click = flow.steps.flatMap((s) => s.clicks).find((c) => c.depth === depth)!;
          const shown = click.options.find((o) => o.value === correct[0]!.value)!;
          expect(rung.rightPick.text).toBe(shown.text);
          const why = correct[0]!.why;
          expect(rung.rightPick.why).toBe(why !== undefined && why !== "" ? why : undefined);
        }
      }),
      RUNS,
    );
    expect(seen.present).toBeGreaterThan(0);
    expect(seen.absentWithFault).toBeGreaterThan(0);
  });

  it("carries a why only when the option has one", () => {
    fc.assert(
      fc.property(arbDrill, arbChoices, (drill, choices) => {
        const picks = walkTree(drill, "toc", choices);
        const m = gradePicks(drill, "toc", picks);
        const rung = buildRungModel(m, labelOf, { drill, method: "toc", names, picks });
        if (rung.rightPick === undefined) return;
        const text = JSON.stringify(drill);
        expect(text).toContain(JSON.stringify(rung.rightPick.why ?? "").slice(1, -1));
      }),
      RUNS,
    );
  });

  it("is never present without drill data", () => {
    fc.assert(
      fc.property(arbDrill, arbChoices, (drill, choices) => {
        const m = gradePicks(drill, "toc", walkTree(drill, "toc", choices));
        expect(buildRungModel(m, labelOf).rightPick).toBeUndefined();
      }),
      RUNS,
    );
  });
});

describe("ML-P9: the light follows the overall result of the real grader", () => {
  it("is lit if and only if the overall result is correct, 2023 route included", () => {
    fc.assert(
      fc.property(arbDrill, arbChoices, fc.boolean(), (drill, choices, takeMoved) => {
        const picks =
          takeMoved && drill.def.movedFrom !== undefined
            ? [drill.def.movedFrom.keyword, ...drill.def.movedFrom.legs.flat().map((s) => s.value)]
            : walkTree(drill, "toc", choices);
        const m = gradePicks(drill, "toc", picks);
        const rung = buildRungModel(m, labelOf, { drill, method: "toc", names, picks });
        expect(rung.lit).toBe(m.overall === "correct" && gradedOf(m).length > 0);
        if (m.matchedMovedFrom) expect(rung.lit).toBe(false);
      }),
      RUNS,
    );
  });
});
