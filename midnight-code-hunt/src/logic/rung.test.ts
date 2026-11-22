// Uses fictional fixtures only. Not real NEC content.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  articleWithPartsDrill,
  movedArticleDrill,
  twoKeywordDrill,
} from "../../test/fixtures/fixtureDrills";
import { gradePicks } from "../../test/support/attempts";
import { APP_ROOT } from "../../test/support/files";
import { names } from "../../test/support/namesIndex";
import type { ResultModel, ResultRow } from "./grading";
import { buildRungModel, type GradedRow } from "./rung";

const labelOf = (row: GradedRow): string => (row.kind === "keyword" ? "Keyword" : `${row.kind}:${row.level}`);

const ARTICLE = ["Fictional gizmo wiring", "Chapter 4", "Article 481", "Part II", "481.12"];
const ctx = (picks: readonly string[]) => ({ drill: articleWithPartsDrill, method: "toc" as const, names, picks });

function model(rows: ResultRow[], overall: "correct" | "incorrect", moved = false): ResultModel {
  return {
    overall,
    rows,
    matched: overall === "correct",
    matchedMovedFrom: moved,
    verdictsAgainst: moved ? "2023" : "2026",
    timeUp: false,
    elapsedSeconds: 1,
    answer: "a",
    citation: "c",
    hint: "h",
  };
}

const states = (m: ReturnType<typeof buildRungModel>) => m.contacts.map((c) => c.state);

describe("ML-D1: examples", () => {
  it("a wrong keyword with a right path: the fault is the first contact", () => {
    const m = model(
      [
        { kind: "keyword", pickText: "k", verdict: "incorrect" },
        { kind: "step", level: "chapter", pickText: "c", verdict: "correct", synthetic: false },
        { kind: "step", level: "article", pickText: "a", verdict: "correct", synthetic: false },
      ],
      "incorrect",
    );
    const rung = buildRungModel(m, labelOf);
    expect(states(rung)).toEqual(["fault", "unpowered", "unpowered"]);
    expect(rung.lit).toBe(false);
    expect(rung.fault).toEqual({ position: 1, stepLabel: "Keyword" });
  });

  it("a wrong article, then unanswered rows: closed, fault, no power", () => {
    const picks = [ARTICLE[0]!, ARTICLE[1]!, "Article 482"];
    const result = gradePicks(articleWithPartsDrill, "toc", picks);
    const rung = buildRungModel(result, labelOf, ctx(picks));
    expect(states(rung)).toEqual(["closed", "closed", "fault", "unpowered", "unpowered"]);
    expect(rung.fault?.position).toBe(3);
    expect(rung.rightPick).toEqual({ text: "Article 481" });
  });

  it("an extra pick after a complete path: the extra row is the fault and has no right pick", () => {
    const m = model(
      [
        { kind: "keyword", pickText: "k", verdict: "correct" },
        { kind: "step", level: "section", pickText: "s", verdict: "correct", synthetic: false },
        { kind: "extra", level: "section", pickText: "x", verdict: "incorrect" },
      ],
      "incorrect",
    );
    const rung = buildRungModel(m, labelOf, ctx(["Fictional gizmo wiring", "Chapter 4"]));
    expect(states(rung)).toEqual(["closed", "closed", "fault"]);
    expect(rung.rightPick).toBeUndefined();
  });

  it("a synthetic part row at the fault has no right pick", () => {
    const m = model(
      [
        { kind: "keyword", pickText: "k", verdict: "correct" },
        { kind: "step", level: "part", verdict: "incorrect", synthetic: true },
      ],
      "incorrect",
    );
    const rung = buildRungModel(m, labelOf, ctx(["Fictional gizmo wiring"]));
    expect(states(rung)).toEqual(["closed", "fault"]);
    expect(rung.rightPick).toBeUndefined();
  });

  it("zero picks at expiry: the keyword contact is the fault and no pick text is carried", () => {
    const result = gradePicks(articleWithPartsDrill, "toc", []);
    const rung = buildRungModel(result, labelOf, ctx([]));
    expect(rung.contacts[0]!.state).toBe("fault");
    expect(rung.contacts[0]!.pickText).toBeUndefined();
    expect(rung.contacts.slice(1).every((c) => c.state === "unpowered")).toBe(true);
    expect(rung.rightPick).toEqual({ text: "Fictional gizmo wiring" });
  });

  it("a moved result with no divergence puts the fault on the last contact", () => {
    const m = model(
      [
        { kind: "keyword", pickText: "k", verdict: "correct" },
        { kind: "step", level: "chapter", pickText: "c", verdict: "correct", synthetic: false },
        { kind: "step", level: "article", pickText: "a", verdict: "correct", synthetic: false },
      ],
      "incorrect",
      true,
    );
    const rung = buildRungModel(m, labelOf, ctx(["Fictional gizmo wiring", "Chapter 4", "Article 481"]));
    expect(states(rung)).toEqual(["closed", "closed", "fault"]);
    expect(rung.lit).toBe(false);
    expect(buildRungModel(m, labelOf).fault?.position).toBe(3);
  });

  it("a moved result with drill data: the fault is the first pick off the 2026 route", () => {
    const picks = ["Fictional doohickey", "Chapter 5", "Article 541", "541.5"];
    const result = gradePicks(movedArticleDrill, "toc", picks);
    expect(result.matchedMovedFrom).toBe(true);
    const rung = buildRungModel(result, labelOf, { drill: movedArticleDrill, method: "toc", names, picks });
    expect(states(rung)).toEqual(["closed", "fault", "unpowered", "unpowered"]);
    expect(rung.lit).toBe(false);
  });

  it("no drill data: no right pick, and no throw", () => {
    const picks = [ARTICLE[0]!, ARTICLE[1]!, "Article 482"];
    const rung = buildRungModel(gradePicks(articleWithPartsDrill, "toc", picks), labelOf);
    expect(rung.fault?.position).toBe(3);
    expect(rung.rightPick).toBeUndefined();
  });

  it("more than one correct option at the fault: no right pick", () => {
    const result = gradePicks(twoKeywordDrill, "toc", []);
    const rung = buildRungModel(result, labelOf, { drill: twoKeywordDrill, method: "toc", names, picks: [] });
    expect(rung.contacts[0]!.state).toBe("fault");
    expect(rung.rightPick).toBeUndefined();
  });

  it("the row line is not a contact", () => {
    const m = model(
      [
        { kind: "keyword", pickText: "k", verdict: "correct" },
        { kind: "row-line", tableWalk: { column: "c", row: "r", value: "v" } },
      ],
      "correct",
    );
    const rung = buildRungModel(m, labelOf);
    expect(rung.contacts).toHaveLength(1);
    expect(rung.lit).toBe(true);
  });

  it("a correct full path lights the light", () => {
    const result = gradePicks(articleWithPartsDrill, "toc", ARTICLE);
    const rung = buildRungModel(result, labelOf, ctx(ARTICLE));
    expect(rung.lit).toBe(true);
    expect(states(rung)).toEqual(Array(5).fill("closed"));
    expect(rung.fault).toBeUndefined();
    expect(rung.rightPick).toBeUndefined();
  });

  it("an empty graded result holds no contact and an unlit light", () => {
    const rung = buildRungModel(model([], "incorrect"), labelOf);
    expect(rung).toEqual({ contacts: [], lit: false });
  });
});

describe("ML-D2: the model stays pure", () => {
  const source = readFileSync(join(APP_ROOT, "src", "logic", "rung.ts"), "utf8");

  it("imports no clock, store, or timer module", () => {
    const imports = [...source.matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1]!);
    for (const spec of imports) expect(spec).not.toMatch(/timer|bestTimes|clock|storage|providers/i);
  });

  it("names none of the time or storage words", () => {
    for (const word of ["setTimeout", "setInterval", "Date.now", "performance.now", "localStorage", "sessionStorage"]) {
      expect(source).not.toContain(word);
    }
    expect(source).not.toMatch(/gradeTrail|gradeAttempt|selectGradingInput\(/);
  });

  it("keeps rung code out of guided.ts", () => {
    const guided = readFileSync(join(APP_ROOT, "src", "logic", "guided.ts"), "utf8");
    expect(guided).not.toMatch(/rung|Rung/);
  });
});
