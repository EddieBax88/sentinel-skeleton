// Founder change of Dec 1, 2026 (job W1): Ghost Voltage's run.
// GR-1: the run's picks walk every drill to the end of its path, on every Method.
// GR-2: the waits and the one-shot interval.
// The shipped drills are checked as data only; the fixture drills are fictional.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { FIXTURE_DRILLS } from "../../test/fixtures/fixtureDrills";
import { GUIDED_FIXTURE_DRILLS } from "../../test/fixtures/guidedDrills";
import { createFakeClock } from "../../test/support/fakeClock";
import { DRILL_LIBRARY } from "../data/drillLibrary";
import { availableMethods } from "../model/methods";
import type { DrillRecord, MethodId } from "../model/types";
import {
  RUN_MIN_LINE_MS,
  RUN_MS_PER_WORD,
  RUN_QUIET_MS,
  after,
  nextRightPick,
  waitAfter,
  wordCount,
} from "./ghostRun";
import { createGuidedReducer } from "./guided";
import { rightPicks } from "./rightPicks";
import { canCheck, treeFor } from "./stepEngine";

const MAX_RUN_PICKS = 16;

/** Starts the Guided reducer, then lets nextRightPick pick until it gives undefined. */
function runIt(drill: DrillRecord, method: MethodId) {
  const reduce = createGuidedReducer();
  let state = reduce({ phase: "idle" }, { type: "START", drill });
  state = reduce(state, { type: "SELECT_METHOD", method });
  const verdicts: string[] = [];
  for (let n = 0; n < MAX_RUN_PICKS; n += 1) {
    if (state.phase !== "guiding") break;
    const value = nextRightPick(drill, method, state.picks);
    if (value === undefined) break;
    const before = state.picks.length;
    state = reduce(state, { type: "PICK", depth: before, value });
    if (state.phase !== "guiding") break;
    expect(state.picks.length).toBe(before + 1);
    verdicts.push(state.feedback?.kind ?? "none");
  }
  return { state, verdicts };
}

function expectFullRun(drill: DrillRecord, method: MethodId) {
  const { state, verdicts } = runIt(drill, method);
  expect(state.phase).toBe("guiding");
  if (state.phase !== "guiding") return;
  expect(verdicts.length).toBeGreaterThanOrEqual(1);
  expect(verdicts.every((v) => v === "correct")).toBe(true);
  expect(canCheck(treeFor(drill, method), state.picks)).toBe(true);
  expect(nextRightPick(drill, method, state.picks)).toBeUndefined();
}

const libraryCases = DRILL_LIBRARY.flatMap((d) => availableMethods(d).map((m) => [d.def.id, m, d] as const));
const fixtureCases = [...FIXTURE_DRILLS, ...GUIDED_FIXTURE_DRILLS].flatMap((d) =>
  availableMethods(d).map((m) => [d.def.id, m, d] as const),
);

describe("GR-1: the run reaches the end of every path", () => {
  it.each(libraryCases)("shipped drill %s with %s", (_id, method, drill) => {
    expectFullRun(drill, method);
  });

  it.each(fixtureCases)("fixture drill %s with %s", (_id, method, drill) => {
    expectFullRun(drill, method);
  });

  it.each(DRILL_LIBRARY.filter((d) => rightPicks(d) !== null).map((d) => [d.def.id, d] as const))(
    "shipped drill %s takes the path the first screen's demo rung takes",
    (_id, drill) => {
      const found = rightPicks(drill)!;
      const { state } = runIt(drill, found.method);
      expect(state.phase).toBe("guiding");
      if (state.phase === "guiding") expect(state.picks).toEqual(found.picks);
    },
  );
});

const wordArb = fc.stringMatching(/^[A-Za-z0-9.,']{1,12}$/);
const linesArb = fc
  .tuple(fc.array(wordArb, { maxLength: 30 }), fc.integer({ min: 1, max: 4 }))
  .map(([words, count]) => {
    const lines: string[][] = Array.from({ length: count }, () => []);
    words.forEach((w, i) => lines[i % count]!.push(w));
    return { words, lines: lines.map((l) => l.join(" ")) };
  });

describe("GR-2: the waits", () => {
  it("counts the words and sets the wait", () => {
    fc.assert(
      fc.property(linesArb, ({ words, lines }) => {
        const padded = [...lines, "", "  "];
        expect(wordCount(lines)).toBe(words.length);
        expect(wordCount(padded)).toBe(words.length);
        expect(waitAfter(padded, false)).toBe(RUN_QUIET_MS);
        const spoken = waitAfter(padded, true);
        expect(spoken).toBe(Math.max(RUN_MIN_LINE_MS, RUN_MS_PER_WORD * words.length));
        expect(spoken).toBeGreaterThanOrEqual(RUN_MIN_LINE_MS);
      }),
    );
  });

  it("acts once at ms, never earlier, never again, and never after a cancel", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 20000 }), (ms) => {
        const clock = createFakeClock(0);
        let calls = 0;
        after(clock, ms, () => {
          calls += 1;
        });
        clock.advance(ms - 1);
        expect(calls).toBe(0);
        clock.advance(1);
        expect(calls).toBe(1);
        clock.advance(ms * 3);
        expect(calls).toBe(1);

        const other = createFakeClock(0);
        let late = 0;
        const cancel = after(other, ms, () => {
          late += 1;
        });
        cancel();
        other.advance(ms * 3);
        expect(late).toBe(0);
      }),
    );
  });
});
