// Uses fictional fixtures only. Not real NEC content.
// Founder change of Dec 1, 2026 (job W2): Ghost Voltage's presenter run. GR-10 to GR-12.
import { AudioProvider, type SpeechLike } from "@sentinel/ghost-voltage";
import { ThemeProvider } from "./AppTheme";
import { SpanishTermsProvider } from "./SpanishTerms";
import { screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { guidedDrill, memoryStorage, modeButton, pick, renderApp, type User } from "../../test/support/appHarness";
import { countingClock, fakeSound, type FakeSound } from "../../test/support/resultHarness";
import { FIXED, PROSE } from "../copy/strings";
import {
  RUN_AIM_MS,
  RUN_BEAT_MS,
  RUN_FLOOR_MS_PER_WORD,
  RUN_FRAME_MARGIN,
  RUN_MIN_LINE_MS,
  RUN_MS_PER_WORD,
  RUN_POLL_MS,
  RUN_QUIET_MS,
  RUN_THEME_STEP_MS,
  jobsLineSpan,
  jobsPickAt,
  nextRightPick,
  wordCount,
} from "../logic/ghostRun";
import { availableMethods } from "../model/methods";
import type { DrillRecord } from "../model/types";

const PICK_MS = RUN_QUIET_MS + RUN_AIM_MS;

/** The number of right picks on the path of the drill with its first Method. */
function totalPicks(drill: DrillRecord): number {
  const method = availableMethods(drill)[0]!;
  const picks: string[] = [];
  for (;;) {
    const value = nextRightPick(drill, method, picks);
    if (value === undefined) return picks.length;
    picks.push(value);
  }
}
const total = totalPicks(guidedDrill);

/** The run's eleven lines, in order (Commit 4 added the jobs line, Commit 6 added five more). */
const RUN_LINES = [
  PROSE.ghostRunStart,
  PROSE.ghostRunJobs,
  PROSE.ghostRunMethod,
  PROSE.ghostRunKeyword,
  PROSE.ghostRunIndex,
  PROSE.ghostRunSection,
  PROSE.ghostRunSpanish,
  PROSE.ghostRunThemes,
  PROSE.ghostRunSecond,
  PROSE.ghostRunMid,
  PROSE.ghostRunEnd,
];

interface Voice {
  speech: SpeechLike;
  log: string[];
  /** Ends the line being spoken. */
  finish(): void;
  spoken(): string[];
}

/** A voice the test controls: it speaks until finish() is called. */
function controlledVoice(): Voice {
  const log: string[] = [];
  let flag = false;
  const speech: SpeechLike = {
    speak: (u) => {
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
    finish: () => {
      flag = false;
    },
    spoken: () => log.filter((l) => l.startsWith("speak:")),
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

const runButton = () => document.querySelector<HTMLButtonElement>("button[data-run]");
const ring = () => document.querySelector<HTMLElement>("[data-ghost-aim]");
const note = () => document.querySelector("[data-testid='ghost-note']");
const verdict = () => document.querySelector(".gv-say p[role='status']");
const mood = () => document.querySelector(".gv-say")!.getAttribute("data-mood");
const closed = () => document.querySelectorAll("ol[data-rung] > li.tr-step[data-state='closed']").length;
const live = () => document.querySelector("[aria-live='polite']")!.textContent ?? "";
const energized = () => document.querySelector(".mch-app")!.getAttribute("data-energized");
const fullPath = () => screen.queryByRole("button", { name: FIXED.showFullPathButton });
const markedIncorrect = () =>
  [...document.querySelectorAll("button")].filter((b) => (b.textContent ?? "").includes(`(${FIXED.verdictIncorrect})`));

/** Advances the clock 50 milliseconds at a time until done() holds; returns the milliseconds used. */
function runUntil(advance: (ms: number) => void, done: () => boolean, maxMs = 200000): number {
  let used = 0;
  while (!done() && used < maxMs) {
    advance(50);
    used += 50;
  }
  expect(done()).toBe(true);
  return used;
}

/** Steps the clock 50 ms at a time until done() holds, finishing each line the voice has said for 700 ms. */
function drive(advance: (ms: number) => void, voice: Voice, done: () => boolean) {
  let said = voice.spoken().length;
  let since = 0;
  for (let i = 0; i < 20000 && !done(); i += 1) {
    advance(50);
    if (voice.spoken().length !== said) {
      said = voice.spoken().length;
      since = 0;
    } else {
      since += 50;
      if (since >= 700) voice.finish();
    }
  }
  expect(done()).toBe(true);
}

async function openGuided(user: User) {
  await user.click(modeButton(FIXED.modeGuided, guidedDrill.def.label));
}

/** A fresh app on the Guided screen with the controlled voice, ready for the click. */
async function setup(withVoice = true) {
  const clock = countingClock();
  const sound = fakeSound();
  const voice = controlledVoice();
  const app = renderApp({ drills: [guidedDrill], clock, wrap: wrapWith(withVoice ? voice.speech : null, sound) });
  await openGuided(app.user);
  voice.finish();
  voice.log.length = 0;
  sound.calls.length = 0;
  return { ...app, clock, sound, voice };
}

describe("GR-10: the presenter run says three lines and its picks are silent", () => {
  it("waits for each line to end before the last right pick, and makes one wrong pick on purpose", async () => {
    const { user, advance: adv, clock: clk, sound: snd, voice } = await setup();
    await user.click(runButton()!);
    expect(voice.log).toEqual(["cancel", "speak:" + PROSE.ghostRunStart]);

    // Commit 6: no pick while the start line or the jobs line is said.
    adv(3000);
    expect(voice.spoken()).toEqual(["speak:" + PROSE.ghostRunStart]);
    expect(note()!.textContent).toBe(PROSE.ghostRunStart);
    expect(verdict()).toBeNull();
    expect(ring()).toBeNull();
    expect(closed()).toBe(0);

    // The jobs line starts when the start line is finished, and still no pick is made.
    voice.finish();
    adv(RUN_POLL_MS);
    expect(voice.log.at(-1)).toBe("speak:" + PROSE.ghostRunJobs);
    expect(note()!.textContent).toBe(PROSE.ghostRunJobs);
    expect(mood()).toBe("happy");
    adv(20000);
    expect(closed()).toBe(0);
    expect(ring()).toBeNull();
    expect(voice.spoken()).toHaveLength(2);

    // The method line: the ring marks the Keyword option, and the pick waits for the line.
    voice.finish();
    adv(RUN_POLL_MS);
    expect(voice.log.at(-1)).toBe("speak:" + PROSE.ghostRunMethod);
    expect(ring()).not.toBeNull();
    expect(ring()!.closest("[role='group']")!.getAttribute("aria-label")).toBe(FIXED.stepKeyword);
    adv(3000);
    expect(closed()).toBe(0);

    // The Keyword, Index and Section lines each start as their contact closes (see explainRun.test.tsx).
    drive(adv, voice, () => voice.log.at(-1) === "speak:" + PROSE.ghostRunSpanish);
    expect(closed()).toBe(total - 1);
    expect(note()!.textContent).toBe(PROSE.ghostRunSpanish);
    expect(screen.getByText(FIXED.spanishBookTerms)).toBeInTheDocument();
    voice.finish();
    // A line is never called finished sooner than the floor for its words.
    adv(RUN_FLOOR_MS_PER_WORD * wordCount([PROSE.ghostRunSpanish]));
    expect(voice.log.at(-1)).toBe("speak:" + PROSE.ghostRunThemes);
    const themeNow = () => document.documentElement.dataset.theme;
    expect(themeNow()).toBe("light");
    adv(RUN_THEME_STEP_MS);
    expect(themeNow()).toBe("high-contrast");
    adv(RUN_THEME_STEP_MS);
    expect(themeNow()).toBe("dark");
    voice.finish();
    adv(RUN_THEME_STEP_MS + RUN_FLOOR_MS_PER_WORD * wordCount([PROSE.ghostRunThemes]));
    // The second-method line: nothing is clicked, and the Method stays Index Keyword Lookup.
    expect(voice.log.at(-1)).toBe("speak:" + PROSE.ghostRunSecond);
    expect(note()!.textContent).toBe(PROSE.ghostRunSecond);
    adv(8000);
    expect(closed()).toBe(total - 1);
    expect(ring()).toBeNull();
    voice.finish();
    adv(RUN_POLL_MS);
    expect(voice.log.at(-1)).toBe("speak:" + PROSE.ghostRunMid);
    expect(note()!.textContent).toBe(PROSE.ghostRunMid);
    expect(mood()).toBe("sass");
    expect(live()).toContain(PROSE.ghostRunMid);

    adv(RUN_BEAT_MS - 1);
    expect(ring()).toBeNull();
    adv(1);
    expect(ring()).not.toBeNull();
    const aimed = ring()!.textContent ?? "";
    adv(RUN_AIM_MS - 1);
    expect(markedIncorrect()).toHaveLength(0);
    adv(1);
    expect(markedIncorrect()).toHaveLength(1);
    expect(markedIncorrect()[0]!.textContent).toContain(aimed);
    expect(closed()).toBe(total - 1);
    expect(snd.cues().filter((c) => c === "drop")).toHaveLength(1);
    expect(note()!.textContent).toBe(PROSE.ghostRunMid);
    expect(voice.spoken()).toHaveLength(10);

    adv(RUN_QUIET_MS - 1);
    expect(ring()).toBeNull();
    adv(1);
    expect(ring()).not.toBeNull();
    expect(ring()!.textContent).not.toContain(`(${FIXED.verdictIncorrect})`);

    adv(RUN_AIM_MS + 3000);
    expect(ring()).not.toBeNull();
    expect(closed()).toBe(total - 1);

    voice.finish();
    adv(RUN_POLL_MS);
    expect(closed()).toBe(total);
    expect(ring()).toBeNull();
    expect(fullPath()).not.toBeNull();
    expect(energized()).toBe("true");
    expect(runButton()!.textContent).toBe(FIXED.yourTurnButton);
    expect(snd.cues().filter((c) => c === "relay")).toHaveLength(total);
    expect(snd.cues().filter((c) => c === "tone")).toHaveLength(1);

    adv(RUN_BEAT_MS - 1);
    expect(note()!.textContent).toBe(PROSE.ghostRunMid);
    adv(1);
    expect(note()!.textContent).toBe(PROSE.ghostRunEnd);
    expect(mood()).toBe("proud");
    expect(live()).toContain(PROSE.ghostRunEnd);
    expect(voice.spoken()).toEqual(RUN_LINES.map((l) => "speak:" + l));
    expect(voice.log).not.toContain("CUT");
    expect(voice.log).not.toContain("speak:" + PROSE.spokenRight);
    expect(voice.log).not.toContain("speak:" + PROSE.spokenWrong);
    expect(clk.active()).toBe(0);
  });

  it("is not stopped by a voice that never finishes", { timeout: 120000 }, async () => {
    const { user, advance, voice } = await setup();
    await user.click(runButton()!);
    // Each line is given at most twice its word wait, and each pick its ring time.
    const lines = RUN_LINES.slice(0, -1).reduce((sum, l) => sum + 2 * Math.max(RUN_MIN_LINE_MS, RUN_MS_PER_WORD * wordCount([l])), 0);
    const bound = lines + (total + 2) * PICK_MS + 5000 + 5 * RUN_THEME_STEP_MS;
    runUntil(advance, () => fullPath() !== null, bound);
    advance(RUN_BEAT_MS);
    expect(voice.spoken().slice(-11)).toEqual(RUN_LINES.map((l) => "speak:" + l));
  });

  it("with no speech uses the quiet time for every line", async () => {
    const { user, advance, clock } = await setup(false);
    await user.click(runButton()!);
    expect(note()!.textContent).toBe(PROSE.ghostRunStart);
    expect(mood()).toBe("happy");
    runUntil(advance, () => closed() === total - 1);
    runUntil(advance, () => note()!.textContent === PROSE.ghostRunMid);
    expect(mood()).toBe("sass");
    const used = runUntil(advance, () => fullPath() !== null);
    expect(used).toBe(RUN_BEAT_MS + RUN_AIM_MS + PICK_MS);
    advance(RUN_BEAT_MS);
    expect(note()!.textContent).toBe(PROSE.ghostRunEnd);
    expect(mood()).toBe("proud");
    expect(clock.active()).toBe(0);
  });

  it("speaks a learner's own pick with the run off, as before", async () => {
    const { user, voice } = await setup();
    await pick(user, FIXED.stepKeyword, "Fictional gadgets");
    expect(voice.spoken()[0]).toBe("speak:" + PROSE.spokenRight);
    expect(verdict()!.textContent).toContain(PROSE.guidedCorrectLine);
  });
});

describe("GR-11: what stops Ghost Voltage's line", () => {
  it("stops the voice and the run at Let me try it", async () => {
    const { user, advance, clock, voice } = await setup();
    await user.click(runButton()!);
    advance(500);
    voice.log.length = 0;
    await user.click(runButton()!);
    expect(voice.log).toEqual(["CUT"]);
    expect(runButton()!.textContent).toBe(FIXED.watchGhostButton);
    expect(note()!.textContent).toBe(PROSE.tipKeyword);
    expect(clock.active()).toBe(0);
    advance(60000);
    expect(closed()).toBe(0);
    expect(voice.spoken()).toEqual([]);
  });

  it("stops the voice at Back", async () => {
    const { user, clock, voice } = await setup();
    await user.click(runButton()!);
    voice.log.length = 0;
    await user.click(screen.getByRole("button", { name: FIXED.backButton }));
    expect(voice.log).toEqual(["CUT"]);
    expect(clock.active()).toBe(0);
  });

  it("stops the run at a learner's pick, and the pick is spoken", async () => {
    const { user, advance, clock, voice } = await setup();
    await user.click(runButton()!);
    advance(500);
    await pick(user, FIXED.stepKeyword, "Fictional gadgets");
    expect(runButton()!.textContent).toBe(FIXED.watchGhostButton);
    expect(clock.active()).toBe(0);
    expect(closed()).toBe(1);
    expect(voice.log).toContain("speak:" + PROSE.spokenRight);
    advance(60000);
    expect(closed()).toBe(1);
  });
});

/** Fixes where the elements sit: the Book Map slot ends at bottom, every other element is at 300 to 340. */
function stubLayout(bottom: number) {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const top = this.classList.contains("book-map-slot") ? bottom - 100 : 300;
    const low = this.classList.contains("book-map-slot") ? bottom : 340;
    return { top, bottom: low, left: 0, right: 0, width: 0, height: low - top, x: 0, y: top, toJSON: () => ({}) } as DOMRect;
  });
  const scrollBy = vi.fn();
  vi.stubGlobal("scrollBy", scrollBy);
  return scrollBy;
}

function stubReducedMotion() {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: /prefers-reduced-motion:\s*reduce/.test(query),
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    onchange: null,
    dispatchEvent: () => false,
  }));
}

describe("GR-12: the page follows the run", () => {
  it("moves down just enough, smoothly, and only while the run runs", async () => {
    const scrollBy = stubLayout(1000);
    const { user, advance } = await setup(false);
    await pick(user, FIXED.stepKeyword, "Fictional gadgets");
    expect(scrollBy).not.toHaveBeenCalled();
    await user.click(runButton()!);
    expect(scrollBy).toHaveBeenCalledWith({ top: 1000 + RUN_FRAME_MARGIN - window.innerHeight, behavior: "smooth" });
    advance(RUN_QUIET_MS);
    await user.click(runButton()!);
    scrollBy.mockClear();
    advance(60000);
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it("moves at once under reduced motion", async () => {
    stubReducedMotion();
    const scrollBy = stubLayout(1000);
    const { user } = await setup(false);
    await user.click(runButton()!);
    expect(scrollBy).toHaveBeenCalledWith({ top: 1000 + RUN_FRAME_MARGIN - window.innerHeight, behavior: "auto" });
  });

  it("does not move when the range already fits", async () => {
    stubReducedMotion();
    const scrollBy = stubLayout(500);
    const { user, advance, sound } = await setup(false);
    await user.click(runButton()!);
    runUntil(advance, () => sound.cues().filter((c) => c === "relay").length === 1);
    expect(scrollBy).not.toHaveBeenCalled();
  });
});
