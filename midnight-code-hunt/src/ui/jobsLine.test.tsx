// Uses fictional fixtures only. Not real NEC content.
// Master polish, Commit 4 (Dec 2, 2026), item A: the jobs line in Ghost Voltage's run.
import { AudioProvider, type SpeechLike } from "@sentinel/ghost-voltage";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import fc from "fast-check";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { guidedDrill, memoryStorage, modeButton, renderApp } from "../../test/support/appHarness";
import { countingClock, fakeSound, type FakeSound } from "../../test/support/resultHarness";
import { FIXED, PROSE } from "../copy/strings";
import {
  RUN_JOBS_QUIET_MS,
  RUN_POLL_MS,
  RUN_QUIET_MS,
  jobsLineSpan,
  jobsPickAt,
  nextRightPick,
  rightPicksBeforeLast,
} from "../logic/ghostRun";
import { availableMethods } from "../model/methods";
import { ThemeProvider } from "./AppTheme";
import { SpanishTermsProvider } from "./SpanishTerms";

// The founder's lines, word for word. Commit 6 added five between the jobs line and the Spanish line.
const LINES = [
  "Hello, judges. I'm Ghost Voltage, an electrician with no hands. Watch me find a rule with the Index.",
  "The U.S. expects about 72,700 electrician openings a year. Data centers do not wire themselves, and I have no hands. Most states test you on the code, so learn to find it fast in your own book.",
  "This is Index Keyword Lookup. Start at the back of the book with a keyword.",
  "Keyword found. The Index lists the rule under that word.",
  "The Index entry gives the section number.",
  "Now turn to that section in the book.",
  "Spanish Book Terms on. Now the book words show in two languages.",
  "Dark panels or bright job sites. Same app.",
  "The second method is Table of Contents Lookup. It starts at the front, by chapter.",
  "A wrong pick on purpose. A little grief, then back to the book.",
  "Circuit closed. Your turn to run the book.",
];

const runButton = () => document.querySelector<HTMLButtonElement>("button[data-run]");
const note = () => document.querySelector("[data-testid='ghost-note']");
const closed = () => document.querySelectorAll("ol[data-rung] > li.tr-step[data-state='closed']").length;
const fullPath = () => screen.queryByRole("button", { name: FIXED.showFullPathButton });

/** A voice the test controls. It records, for each line, whether the voice was still busy when the line began. */
function controlledVoice() {
  const log: string[] = [];
  const cutIn: string[] = [];
  let flag = false;
  const speech: SpeechLike = {
    speak: (u) => {
      if (flag) cutIn.push(u.text);
      log.push(`speak:${u.text}`);
      flag = true;
    },
    cancel: () => {
      log.push(flag ? "CUT" : "cancel");
      flag = false;
    },
    getVoices: () => [],
    get speaking() {
      return flag;
    },
    get pending() {
      return false;
    },
  };
  return {
    speech,
    log,
    cutIn,
    finish: () => {
      flag = false;
    },
    spoken: () => log.filter((l) => l.startsWith("speak:")).map((l) => l.slice(6)),
  };
}

const wrapWith = (speech: SpeechLike | null, sound: FakeSound) => (children: ReactNode) => (
  <ThemeProvider>
    <AudioProvider engine={sound.engine} speech={speech} readyLine={FIXED.voiceReady}>
      <SpanishTermsProvider storage={memoryStorage()}>{children}</SpanishTermsProvider>
    </AudioProvider>
  </ThemeProvider>
);

beforeEach(() => {
  vi.stubGlobal(
    "SpeechSynthesisUtterance",
    class {
      text: string;
      voice: SpeechSynthesisVoice | null = null;
      lang = "";
      rate = 1;
      constructor(text: string) {
        this.text = text;
      }
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function runUntil(advance: (ms: number) => void, done: () => boolean, maxMs = 200000): number {
  let used = 0;
  while (!done() && used < maxMs) {
    advance(50);
    used += 50;
  }
  expect(done()).toBe(true);
  return used;
}

/** Moves the clock in 50 ms steps, so each step's updates are finished before the next timer fires. */
function wait(advance: (ms: number) => void, ms: number) {
  for (let left = ms; left > 0; left -= 50) advance(Math.min(50, left));
}

async function setup(withVoice = true) {
  const clock = countingClock();
  const sound = fakeSound();
  const voice = controlledVoice();
  const app = renderApp({ drills: [guidedDrill], clock, wrap: wrapWith(withVoice ? voice.speech : null, sound) });
  await app.user.click(modeButton(FIXED.modeGuided, guidedDrill.def.label));
  voice.finish();
  voice.log.length = 0;
  return { ...app, clock, sound, voice };
}

const method = availableMethods(guidedDrill)[0]!;

describe("the jobs line", () => {
  it("is the founder's line, word for word, in PROSE", () => {
    expect(PROSE.ghostRunJobs).toBe(LINES[1]);
    expect(PROSE.ghostRunStart).toBe(LINES[0]);
    expect(PROSE.ghostRunSpanish).toBe(LINES[6]);
    expect(PROSE.ghostRunThemes).toBe(LINES[7]);
    expect(PROSE.ghostRunMid).toBe(LINES[9]);
    expect(PROSE.ghostRunEnd).toBe(LINES[10]);
  });

  it("is said right after the start line, and the eleven lines come in order with none cut by the next", async () => {
    const { user, advance, voice } = await setup();
    await user.click(runButton()!);
    // Every line is finished by the test before the run may go on; a voice that was still busy when
    // a line began, or any cut, fails here.
    const said = () => voice.spoken().length;
    let count = said();
    for (let guard = 0; guard < 6000 && fullPath() === null; guard += 1) {
      advance(50);
      if (said() === count) {
        // The line may be finished as soon as the run has had time to notice.
        if (guard % 40 === 39) voice.finish();
      } else {
        count = said();
      }
    }
    expect(fullPath()).not.toBeNull();
    wait(advance, 1000);
    expect(voice.spoken()).toEqual(LINES);
    expect(voice.cutIn.filter((t) => LINES.includes(t))).toEqual([]);
    expect(voice.log).not.toContain("CUT");
  });

  it("makes no pick during the start line or the jobs line, and the method line waits for the jobs line", async () => {
    const { user, advance, voice } = await setup();
    await user.click(runButton()!);
    wait(advance, 8000);
    expect(closed()).toBe(0);
    expect(voice.spoken()).toEqual([LINES[0]]);
    voice.finish();
    advance(RUN_POLL_MS);
    expect(voice.spoken()).toEqual([LINES[0], LINES[1]]);
    expect(note()!.textContent).toBe(PROSE.ghostRunJobs);
    // However long the jobs line is said, no pick is made and the next line does not start.
    wait(advance, 15000);
    expect(closed()).toBe(0);
    expect(voice.spoken()).toEqual([LINES[0], LINES[1]]);
    expect(note()!.textContent).toBe(PROSE.ghostRunJobs);
    voice.finish();
    advance(RUN_POLL_MS);
    expect(voice.spoken()).toEqual([LINES[0], LINES[1], LINES[2]]);
  });

  it("with Audio Off keeps the jobs line in the bubble for at least 5000 ms before the method line", async () => {
    const { user, advance } = await setup(false);
    await user.click(runButton()!);
    runUntil(advance, () => note()!.textContent === PROSE.ghostRunJobs);
    const stay = runUntil(advance, () => note()!.textContent !== PROSE.ghostRunJobs);
    expect(stay).toBeGreaterThanOrEqual(RUN_JOBS_QUIET_MS);
    expect(note()!.textContent).toBe(PROSE.ghostRunMethod);
    expect(RUN_JOBS_QUIET_MS).toBe(5000);
  });

  it("keeps the other lines at the short quiet time with Audio Off", async () => {
    const { user, advance } = await setup(false);
    await user.click(runButton()!);
    expect(note()!.textContent).toBe(PROSE.ghostRunStart);
    const toJobs = runUntil(advance, () => note()!.textContent === PROSE.ghostRunJobs);
    expect(toJobs).toBeLessThanOrEqual(RUN_QUIET_MS + 1000);
  });

  it("stops at once on a click or a key press while the jobs line is said", async () => {
    for (const how of ["pointer", "key"] as const) {
      const { user, advance, clock, voice } = await setup();
      await user.click(runButton()!);
      wait(advance, 8000);
      voice.finish();
      advance(RUN_POLL_MS);
      expect(note()!.textContent).toBe(PROSE.ghostRunJobs);
      advance(500);
      const before = closed();
      if (how === "pointer") fireEvent.pointerDown(document.body);
      else fireEvent.keyDown(document.body, { key: "a" });
      expect(runButton()!.textContent).toBe(FIXED.watchGhostButton);
      expect(voice.log.at(-1)).toBe("CUT");
      expect(clock.active()).toBe(0);
      wait(advance, 60000);
      expect(closed()).toBe(before);
      expect(voice.spoken()).toEqual([LINES[0], LINES[1]]);
      cleanup();
    }
  });
});

describe("the pick plan for the jobs line", () => {
  it("counts the right picks before the last one", () => {
    const all: string[] = [];
    for (;;) {
      const v = nextRightPick(guidedDrill, method, all);
      if (v === undefined) break;
      all.push(v);
    }
    expect(rightPicksBeforeLast(guidedDrill, method, [])).toBe(all.length - 1);
    expect(rightPicksBeforeLast(guidedDrill, method, all.slice(0, all.length - 1))).toBe(0);
    expect(rightPicksBeforeLast(guidedDrill, method, all)).toBe(0);
  });

  it("spaces any number of picks evenly inside the line, never at its start or end", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 12 }), fc.integer({ min: RUN_JOBS_QUIET_MS, max: 30000 }), (n, span) => {
        const at = Array.from({ length: n }, (_, i) => jobsPickAt(i + 1, n, span));
        expect(at[0]!).toBeGreaterThan(0);
        expect(at[n - 1]!).toBeLessThan(span);
        const gaps = at.slice(1).map((t, i) => t - at[i]!);
        const first = at[0]!;
        for (const g of gaps) expect(Math.abs(g - first)).toBeLessThanOrEqual(1);
      }),
      { numRuns: 200 },
    );
  });

  it("plans at least 5000 ms, and longer for a voice with many words", () => {
    expect(jobsLineSpan(PROSE.ghostRunJobs, false)).toBe(5000);
    expect(jobsLineSpan(PROSE.ghostRunJobs, true)).toBeGreaterThanOrEqual(5000);
  });
});
