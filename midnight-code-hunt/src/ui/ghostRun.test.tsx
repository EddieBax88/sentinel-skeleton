// Uses fictional fixtures only. Not real NEC content.
// Founder change of Dec 1, 2026 (job W1): Ghost Voltage's run, the tips, and the hero button.
// GR-3 to GR-9. Job W2 edits only the assertions on what the run says and when it picks.
import { AudioProvider, speakable, type SpeechLike } from "@sentinel/ghost-voltage";
import { act, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FIXTURE_DRILLS, articleWithPartsDrill } from "../../test/fixtures/fixtureDrills";
import { GUIDED_FIXTURE_DRILLS } from "../../test/fixtures/guidedDrills";
import { tryDrill } from "../../test/fixtures/tryDrill";
import {
  guidedDrill,
  modeButton,
  openGuidedToc,
  pick,
  renderApp,
  type User,
} from "../../test/support/appHarness";
import { APP_ROOT } from "../../test/support/files";
import { countingClock, type ActiveClock } from "../../test/support/resultHarness";
import { FIXED, PROSE } from "../copy/strings";
import { RUN_BEAT_MS, RUN_JOBS_QUIET_MS, RUN_LINE_QUIET_MS, RUN_QUIET_MS } from "../logic/ghostRun";
import { CHAPTER_LABELS } from "../logic/chapters";
import { availableMethods } from "../model/methods";
import type { MethodId } from "../model/types";

// The ring is still. These words are built from pieces so this file holds none of them whole.
const MOTION_WORDS = ["anim" + "ate-", "trans" + "ition", "dura" + "tion-", "ea" + "se-"];
const NO_MOTION = new RegExp(MOTION_WORDS.join("|"), "i");

interface FakeSpeech {
  speech: SpeechLike;
  log: string[];
}

function fakeSpeech(): FakeSpeech {
  const fake: FakeSpeech = { log: [], speech: undefined as unknown as SpeechLike };
  fake.speech = {
    speak: (u) => void fake.log.push(`speak:${u.text}`),
    cancel: () => void fake.log.push("cancel"),
    getVoices: () => [],
  };
  return fake;
}

const wrapWith = (speech: SpeechLike | null) => (children: ReactNode) => (
  <AudioProvider speech={speech} readyLine={FIXED.voiceReady}>
    {children}
  </AudioProvider>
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
});

const runButton = () => document.querySelector<HTMLButtonElement>("button[data-run]");
const ring = () => document.querySelector<HTMLElement>("[data-ghost-aim]");
const note = () => document.querySelector("[data-testid='ghost-note']");
const verdict = () => document.querySelector(".gv-say p[role='status']");
const mood = () => document.querySelector(".gv-say")!.getAttribute("data-mood");
const closed = () => document.querySelectorAll("ol[data-rung] > li.tr-step[data-state='closed']").length;
const live = () => document.querySelector("[aria-live='polite']")!.textContent ?? "";
const energized = () => document.querySelector(".mch-app")!.getAttribute("data-energized");
const lightLit = () => document.querySelector(".tr-light")!.getAttribute("data-lit");
const fullPath = () => screen.queryByRole("button", { name: FIXED.showFullPathButton });
const whereLook = () => screen.queryByRole("button", { name: FIXED.whereLookButton });
const openGroupEl = () =>
  [...document.querySelectorAll<HTMLElement>("[role='group']")].filter((g) => g.querySelector("button")).at(-1)!;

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

async function openGuided(user: User, drill = guidedDrill) {
  await user.click(modeButton(FIXED.modeGuided, drill.def.label));
}

const TIP_OF_GROUP: Readonly<Record<string, string>> = {
  [FIXED.stepKeyword]: PROSE.tipKeyword,
  [FIXED.indexEntryGroup]: PROSE.tipIndexEntry,
  [FIXED.indexNumberGroup]: PROSE.tipIndexNumber,
  [FIXED.stepChapter]: PROSE.tipChapter,
  [FIXED.stepArticle]: PROSE.tipArticle,
  [FIXED.stepPart]: PROSE.tipPart,
  [FIXED.stepSection]: PROSE.tipSection,
  [FIXED.stepTable]: PROSE.tipTable,
};

const methodRadio = (method: MethodId) =>
  screen.getByRole("radio", { name: method === "toc" ? /Table of Contents Lookup/ : /Index Keyword Lookup/ });

describe("GR-3: before the first pick", () => {
  it("shows the keyword tip, the two buttons, and starts no interval", async () => {
    const clock = countingClock();
    const { user } = renderApp({ drills: [guidedDrill], clock });
    await openGuided(user);
    expect(note()!.textContent).toBe(PROSE.tipKeyword);
    expect(mood()).toBe("idle");
    expect(verdict()).toBeNull();
    expect(runButton()!.textContent).toBe(FIXED.watchGhostButton);
    for (const b of [runButton()!, whereLook()!]) {
      expect(b.className.split(/\s+/)).toEqual(expect.arrayContaining(["min-h-[44px]", "min-w-[44px]"]));
    }
    expect(clock.started).toEqual([]);
    expect(clock.active()).toBe(0);
  });
});

describe("GR-4: the run with Audio On", () => {
  it("speaks, waits, rings, picks, and hands the drill back", async () => {
    const clock = countingClock();
    const fake = fakeSpeech();
    const { user, advance } = renderApp({ drills: [guidedDrill], clock, wrap: wrapWith(fake.speech) });
    await openGuided(user);
    fake.log.length = 0;
    await user.click(runButton()!);
    expect(fake.log).toEqual(["cancel", "speak:" + PROSE.ghostRunStart]);
    expect(note()!.textContent).toBe(PROSE.ghostRunStart);
    expect(mood()).toBe("happy");
    expect(live()).toContain(PROSE.ghostRunStart);
    expect(runButton()!.textContent).toBe(FIXED.letMeTryButton);
    expect(whereLook()).toBeNull();

    // Commit 6: no pick while the start line and the jobs line are said. The ring marks the Keyword
    // option during the method line, and the pick is made when that line is finished.
    runUntil(advance, () => ring() !== null);
    expect(closed()).toBe(0);
    expect(note()!.textContent).toBe(PROSE.ghostRunMethod);
    expect(ring()!.closest("[role='group']")!.getAttribute("aria-label")).toBe(FIXED.stepKeyword);
    expect(ring()!.className).not.toMatch(NO_MOTION);
    expect(fake.log.filter((l) => l.startsWith("speak:"))).toEqual(
      [PROSE.ghostRunStart, PROSE.ghostRunJobs, PROSE.ghostRunMethod].map((l) => "speak:" + l),
    );
    runUntil(advance, () => closed() === 1);
    expect(verdict()).toBeNull();

    runUntil(advance, () => fullPath() !== null);
    expect(fake.log).not.toContain("speak:" + PROSE.spokenRight);
    expect(fake.log).not.toContain("speak:" + PROSE.spokenWrong);
    expect(lightLit()).toBe("true");
    expect(energized()).toBe("true");
    expect(runButton()!.textContent).toBe(FIXED.yourTurnButton);
    expect(document.activeElement).toBe(fullPath());

    const used = runUntil(advance, () => note()!.textContent === PROSE.ghostRunEnd);
    expect(used).toBe(RUN_BEAT_MS);
    expect(mood()).toBe("proud");
    expect(fake.log.filter((l) => l.startsWith("speak:"))).toEqual(
      [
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
      ].map((l) => "speak:" + l),
    );
    expect(live()).toContain(PROSE.ghostRunEnd);
    expect(clock.active()).toBe(0);
  });

  it("with Audio Off waits the quiet time, and says nothing", async () => {
    const clock = countingClock();
    const fake = fakeSpeech();
    const { user, advance } = renderApp({ drills: [guidedDrill], clock, wrap: wrapWith(fake.speech) });
    await openGuided(user);
    await user.click(screen.getByRole("switch", { name: FIXED.audioLabel }));
    fake.log.length = 0;
    await user.click(runButton()!);
    // Commit 6: the start line is held 1200 ms and the jobs line 5000 ms, with no pick. The method
    // line then starts with the ring on the Keyword option, and the pick comes 2500 ms later.
    const toRing = runUntil(advance, () => ring() !== null);
    expect(toRing).toBeGreaterThanOrEqual(RUN_QUIET_MS + RUN_JOBS_QUIET_MS);
    expect(toRing).toBeLessThanOrEqual(RUN_QUIET_MS + RUN_JOBS_QUIET_MS + 200);
    expect(closed()).toBe(0);
    expect(note()!.textContent).toBe(PROSE.ghostRunMethod);
    const toPick = runUntil(advance, () => closed() === 1);
    expect(toPick).toBeGreaterThanOrEqual(RUN_LINE_QUIET_MS);
    expect(toPick).toBeLessThanOrEqual(RUN_LINE_QUIET_MS + 200);
    expect(fake.log.filter((l) => l.startsWith("speak:"))).toEqual([]);
  });

  it("under reduced motion still shows the ring, with no motion class", async () => {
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
    const clock = countingClock();
    const { user, advance } = renderApp({ drills: [guidedDrill], clock, wrap: wrapWith(null) });
    await openGuided(user);
    await user.click(runButton()!);
    runUntil(advance, () => ring() !== null);
    expect(ring()!.className).not.toMatch(NO_MOTION);
  });

  it("draws the ring in index.css with a box-shadow and no motion", () => {
    const css = readFileSync(join(APP_ROOT, "src", "styles", "index.css"), "utf8");
    const rule = /button\[data-ghost-aim\]:not\(:disabled\) \{([^}]*)\}/.exec(css);
    expect(rule).not.toBeNull();
    expect(rule![1]).toMatch(/box-shadow:/);
    expect(rule![1]).not.toMatch(new RegExp(["anim" + "ation", "trans" + "ition"].join("|")));
  });
});

describe("GR-5: what stops the run", () => {
  it("stops when the learner presses Let me try it, and the learner's pick still counts", async () => {
    const clock = countingClock();
    const { user, advance } = renderApp({ drills: [guidedDrill], clock, wrap: wrapWith(null) });
    await openGuidedToc(user);
    await user.click(runButton()!);
    runUntil(advance, () => closed() === 1);
    await user.click(runButton()!);
    expect(runButton()!.textContent).toBe(FIXED.watchGhostButton);
    expect(clock.active()).toBe(0);
    advance(60000);
    expect(closed()).toBe(1);
    expect(ring()).toBeNull();
    await pick(user, "Chapter", CHAPTER_LABELS[4]!);
    expect(closed()).toBe(2);
  });

  it("stops at the learner's own pick during the first wait", async () => {
    const clock = countingClock();
    const { user, advance } = renderApp({ drills: [guidedDrill], clock, wrap: wrapWith(null) });
    await openGuided(user);
    await user.click(runButton()!);
    advance(100);
    await pick(user, FIXED.stepKeyword, "Fictional gadgets");
    expect(closed()).toBe(1);
    expect(verdict()!.textContent).toContain(PROSE.guidedCorrectLine);
    expect(runButton()!.textContent).toBe(FIXED.watchGhostButton);
    expect(clock.active()).toBe(0);
    advance(60000);
    expect(closed()).toBe(1);
  });

  it("stops when the Method changes or the learner goes Back", async () => {
    const clock = countingClock();
    const { user } = renderApp({ drills: [guidedDrill], clock, wrap: wrapWith(null) });
    await openGuided(user);
    await user.click(runButton()!);
    expect(clock.active()).toBeGreaterThanOrEqual(1);
    await user.click(methodRadio("toc"));
    expect(clock.active()).toBe(0);
    await user.click(runButton()!);
    expect(clock.active()).toBeGreaterThanOrEqual(1);
    await user.click(screen.getByRole("button", { name: FIXED.backButton }));
    expect(clock.active()).toBe(0);
  });
});

describe("GR-6: Your turn", () => {
  it("starts the same drill over with the run's Method", async () => {
    const clock = countingClock();
    const fake = fakeSpeech();
    const { user, advance } = renderApp({ drills: [guidedDrill], clock, wrap: wrapWith(fake.speech) });
    await openGuidedToc(user);
    await user.click(runButton()!);
    runUntil(advance, () => note() !== null && note()!.textContent === PROSE.ghostRunEnd);
    fake.log.length = 0;
    await user.click(runButton()!);
    expect(closed()).toBe(0);
    expect(fullPath()).toBeNull();
    expect(methodRadio("toc")).toBeChecked();
    expect(document.activeElement!.tagName).toBe("H2");
    expect(document.activeElement!.textContent).toBe(FIXED.stepKeyword);
    expect(fake.log).toEqual(["cancel", "speak:" + speakable(guidedDrill.question), "speak:" + FIXED.stepKeyword]);
    expect(note()!.textContent).toBe(PROSE.tipKeyword);
    expect(energized()).toBe("false");
    expect(clock.active()).toBe(0);
  });

  it("pressed before the hand-back line, cancels it", async () => {
    const clock = countingClock();
    const { user, advance } = renderApp({ drills: [guidedDrill], clock, wrap: wrapWith(null) });
    await openGuidedToc(user);
    await user.click(runButton()!);
    runUntil(advance, () => fullPath() !== null);
    expect(clock.active()).toBe(1);
    await user.click(runButton()!);
    expect(clock.active()).toBe(0);
    advance(20000);
    expect(note()!.textContent).toBe(PROSE.tipKeyword);
  });
});

describe("GR-7: Where do I look? on every group", () => {
  const cases = [...FIXTURE_DRILLS, ...GUIDED_FIXTURE_DRILLS].flatMap((d) =>
    availableMethods(d).map((m) => [d.def.id, m, d] as const),
  );
  it.each(cases)("%s with %s", { timeout: 120000 }, async (_id, method, drill) => {
    const clock = countingClock();
    const fake = fakeSpeech();
    const { user, advance } = renderApp({ drills: [drill], clock, wrap: wrapWith(fake.speech) });
    await openGuided(user, drill);
    await user.click(methodRadio(method));
    for (let n = 0; n < 16 && fullPath() === null; n += 1) {
      const group = openGroupEl().getAttribute("aria-label")!;
      const tip = TIP_OF_GROUP[group]!;
      expect(tip, group).toBeDefined();
      fake.log.length = 0;
      await user.click(whereLook()!);
      expect(note()!.textContent).toBe(tip);
      expect(mood()).toBe("idle");
      expect(fake.log).toEqual(["cancel", "speak:" + speakable(tip)]);
      expect(live()).toContain(tip);
      const before = closed();
      await user.click(runButton()!);
      runUntil(advance, () => closed() > before || fullPath() !== null, 60000);
      const stop = runButton();
      if (stop !== null && stop.getAttribute("data-run") === "running") await user.click(stop);
    }
    expect(fullPath()).not.toBeNull();
    expect(whereLook()).toBeNull();
  });
});

describe("GR-8: the first screen's Watch Ghost run it", () => {
  it("follows the Try button, is not primary, and opens the run", async () => {
    const clock = countingClock();
    const fake = fakeSpeech();
    const { user, advance } = renderApp({
      drills: [tryDrill, articleWithPartsDrill],
      clock,
      wrap: wrapWith(fake.speech),
    });
    const tryButton = screen.getByRole("button", { name: FIXED.tryGuidedButton });
    const watch = screen.getByRole("button", { name: FIXED.watchGhostButton });
    expect(tryButton.nextElementSibling).toBe(watch);
    expect(watch.className.split(/\s+/)).not.toContain("bg-primary");
    expect(watch.className.split(/\s+/)).toEqual(expect.arrayContaining(["min-h-[44px]", "min-w-[44px]"]));
    fake.log.length = 0;
    await user.click(watch);
    expect(document.querySelector("h1")!.textContent).toBe(tryDrill.def.label);
    expect(methodRadio("index")).toBeChecked();
    expect(fake.log).toEqual(["cancel", "speak:" + PROSE.ghostRunStart]);
    expect(note()!.textContent).toBe(PROSE.ghostRunStart);
    expect(runButton()!.textContent).toBe(FIXED.letMeTryButton);
    advance(RUN_QUIET_MS);
    expect(ring()).toBeNull();
    runUntil(advance, () => ring() !== null);
  });

  it("is not shown without the Try_Drill", () => {
    renderApp({ drills: [articleWithPartsDrill] });
    expect(screen.queryByRole("button", { name: FIXED.watchGhostButton })).toBeNull();
  });
});

describe("GR-9: the run's intervals", () => {
  it("ends with the hand-back line and leaves none running", async () => {
    const clock: ActiveClock = countingClock();
    const { user, advance } = renderApp({ drills: [guidedDrill], clock, wrap: wrapWith(null) });
    await openGuided(user);
    await user.click(runButton()!);
    runUntil(advance, () => note() !== null && note()!.textContent === PROSE.ghostRunEnd);
    expect(clock.active()).toBe(0);
    expect(clock.started.length).toBeGreaterThanOrEqual(1);
    act(() => clock.advance(1000));
    expect(clock.active()).toBe(0);
  });
});
