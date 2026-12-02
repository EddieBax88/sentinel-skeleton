// Founder change of Dec 1, 2026 (job W2): Ghost Voltage's presenter run.
// GR-13: the wrong pick on purpose, the last right pick, when a line is finished, the poll, and the frame.
// The shipped drills are checked as data only; the fixture drills are fictional.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { FIXTURE_DRILLS } from "../../test/fixtures/fixtureDrills";
import { GUIDED_FIXTURE_DRILLS } from "../../test/fixtures/guidedDrills";
import { createFakeClock } from "../../test/support/fakeClock";
import { DRILL_LIBRARY } from "../data/drillLibrary";
import { availableMethods } from "../model/methods";
import type { DrillRecord } from "../model/types";
import {
  RUN_FLOOR_MS_PER_WORD,
  RUN_FRAME_MARGIN,
  RUN_POLL_MS,
  RUN_QUIET_MS,
  RUN_SETTLE_MS,
  frameShift,
  isLastRightPick,
  lineDone,
  nextRightPick,
  nextWrongPick,
  until,
  waitAfter,
  wordCount,
} from "./ghostRun";
import { judgePick } from "./guided";
import { canCheck, treeFor } from "./stepEngine";

const MAX_RUN_PICKS = 16;

const cases = [...DRILL_LIBRARY, ...FIXTURE_DRILLS, ...GUIDED_FIXTURE_DRILLS].flatMap((drill: DrillRecord) =>
  availableMethods(drill).map((method) => [drill.def.id, method, drill] as const),
);

describe("GR-13: the wrong pick, the last right pick, and the finished line", () => {
  it.each(cases)("%s with %s: every click has a wrong Option or none, and the last right pick is found once", (_id, method, drill) => {
    const tree = treeFor(drill, method);
    const picks: string[] = [];
    let lastCount = 0;
    for (let n = 0; n < MAX_RUN_PICKS; n += 1) {
      const right = nextRightPick(drill, method, picks);
      if (right === undefined) break;
      const wrong = nextWrongPick(drill, method, picks);
      if (wrong !== undefined) {
        expect(wrong).not.toBe(right);
        const judged = judgePick(drill, method, picks, picks.length, wrong);
        expect(judged.offered).toBe(true);
        expect(judged.offered && judged.verdict).toBe("incorrect");
      }
      const last = isLastRightPick(drill, method, picks);
      expect(last).toBe(canCheck(tree, [...picks, right]));
      if (last) lastCount += 1;
      picks.push(right);
    }
    expect(canCheck(tree, picks)).toBe(true);
    expect(lastCount).toBe(1);
    expect(nextWrongPick(drill, method, picks)).toBeUndefined();
    expect(isLastRightPick(drill, method, picks)).toBe(false);
  });

  const lines = fc
    .array(fc.stringMatching(/^[A-Za-z0-9.,']{1,12}$/), { minLength: 1, maxLength: 30 })
    .map((words) => words.join(" "));

  it("a line is finished by the quiet time without speech, and by the floor or the cap with speech", () => {
    fc.assert(
      fc.property(lines, fc.integer({ min: 0, max: 60000 }), fc.boolean(), (line, ms, busy) => {
        expect(lineDone(line, ms, false, busy)).toBe(ms >= RUN_QUIET_MS);
        const floor = Math.max(RUN_SETTLE_MS, RUN_FLOOR_MS_PER_WORD * wordCount([line]));
        const cap = 2 * waitAfter([line], true);
        expect(floor).toBeLessThan(cap);
        expect(lineDone(line, ms, true, true)).toBe(ms >= cap);
        expect(lineDone(line, ms, true, false)).toBe(ms >= floor);
      }),
    );
  });

  it("until() calls done once at the poll that turns true, and never after a cancel", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 50 }), (polls) => {
        const clock = createFakeClock(0);
        let checks = 0;
        let dones = 0;
        until(
          clock,
          () => {
            checks += 1;
            return checks >= polls;
          },
          () => {
            dones += 1;
          },
        );
        clock.advance(polls * RUN_POLL_MS - 1);
        expect(dones).toBe(0);
        clock.advance(1);
        expect(dones).toBe(1);
        expect(checks).toBe(polls);
        clock.advance(100 * RUN_POLL_MS);
        expect(dones).toBe(1);
        expect(checks).toBe(polls);

        const other = createFakeClock(0);
        let calls = 0;
        const cancel = until(
          other,
          () => {
            calls += 1;
            return true;
          },
          () => {
            calls += 1;
          },
        );
        cancel();
        other.advance(100 * RUN_POLL_MS);
        expect(calls).toBe(0);
      }),
    );
  });

  it("frameShift puts the range in the view with its margin, or the top of a tall range at the margin", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -3000, max: 3000 }),
        fc.integer({ min: 0, max: 3000 }),
        fc.integer({ min: 200, max: 2000 }),
        (top, size, height) => {
          const shift = frameShift(top, top + size, height);
          if (size + 2 * RUN_FRAME_MARGIN <= height) {
            expect(top - shift).toBeGreaterThanOrEqual(0);
            expect(top + size - shift + RUN_FRAME_MARGIN).toBeLessThanOrEqual(height);
            if (top >= 0 && top + size + RUN_FRAME_MARGIN <= height) expect(shift).toBe(0);
          } else {
            expect(top - shift).toBe(RUN_FRAME_MARGIN);
          }
        },
      ),
    );
  });
});
