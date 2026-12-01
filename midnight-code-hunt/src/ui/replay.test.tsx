// Uses fictional fixtures only. Not real NEC content.
// The demo rung on the first screen, Replay on the Guided end screen, and the page's lights.
import { AudioProvider, speakable, type SpeechLike } from "@sentinel/ghost-voltage";
import { act, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { tryDrill } from "../../test/fixtures/tryDrill";
import {
  guidedDrill,
  renderApp,
  toBrokenResult,
  toCorrectResult,
  toGuidedEnd,
} from "../../test/support/appHarness";
import { FIXED } from "../copy/strings";
import { rightPicks } from "../logic/rightPicks";
import { REPLAY_STEP_MS } from "./RungReplay";

const PATH_LENGTH = rightPicks(tryDrill)!.picks.length;
const SWEEP_MS = 150 * (PATH_LENGTH + 4);

const app = () => document.querySelector(".mch-app")!;
const energized = () => app().getAttribute("data-energized");
const heroGhost = () => document.querySelector(".mch-hero-say .gv-ghost")!.getAttribute("data-mood");
const shapes = () => [...document.querySelectorAll(".mch-replay .tr-contact")].map((c) => c.getAttribute("data-shape"));
const closed = () => shapes().filter((s) => s === "closed").length;
const lightLit = () => document.querySelector(".mch-replay .tr-light")!.getAttribute("data-lit");
const replayDemo = () => screen.queryByRole("button", { name: FIXED.replayDemoButton });

function reduceMotion() {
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

function fakeSpeech() {
  const log: string[] = [];
  const speech: SpeechLike = {
    speak: (u) => void log.push(`speak:${u.text}`),
    cancel: () => void log.push("cancel"),
    getVoices: () => [],
  };
  return { log, speech };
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
      constructor(text: string) {
        this.text = text;
      }
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the demo rung on the first screen", () => {
  it("has a path of more than one contact to play", () => {
    expect(PATH_LENGTH).toBeGreaterThan(1);
  });

  it("starts open, closes one contact for each step of the clock, and rests lit", () => {
    const r = renderApp({ drills: [tryDrill] });
    expect(shapes()).toHaveLength(PATH_LENGTH);
    expect(closed()).toBe(0);
    expect(heroGhost()).toBe("idle");
    r.advance(REPLAY_STEP_MS);
    expect(closed()).toBe(1);
    // Enough time for every contact to close and one more for the light.
    r.advance(REPLAY_STEP_MS * PATH_LENGTH);
    r.advance(SWEEP_MS);
    expect(closed()).toBe(PATH_LENGTH);
    expect(lightLit()).toBe("true");
    expect(heroGhost()).toBe("proud");
    // The first screen never turns the page's lights on.
    expect(energized()).toBe("false");
  });

  it("goes back to open and idle when Replay demo is pressed", async () => {
    const r = renderApp({ drills: [tryDrill] });
    r.advance(REPLAY_STEP_MS * (PATH_LENGTH + 1));
    r.advance(SWEEP_MS);
    expect(heroGhost()).toBe("proud");
    await r.user.click(replayDemo()!);
    expect(closed()).toBe(0);
    expect(heroGhost()).toBe("idle");
    r.advance(REPLAY_STEP_MS);
    expect(closed()).toBe(1);
    r.advance(REPLAY_STEP_MS * PATH_LENGTH);
    r.advance(SWEEP_MS);
    expect(lightLit()).toBe("true");
    expect(energized()).toBe("false");
  });

  it("is lit at once under reduced motion, with no Replay demo button", () => {
    reduceMotion();
    renderApp({ drills: [tryDrill] });
    expect(closed()).toBe(PATH_LENGTH);
    expect(heroGhost()).toBe("proud");
    expect(replayDemo()).toBeNull();
    expect(energized()).toBe("false");
  });

  it("is not drawn when the Try_Drill is not listed", () => {
    renderApp();
    expect(document.querySelector(".mch-replay")).toBeNull();
    expect(replayDemo()).toBeNull();
  });
});

describe("Replay full path and the page's lights", () => {
  it("keeps the page lit from the last Guided pick, turns it off for a replay, and lights it again after the replay", async () => {
    const r = renderApp({ drills: [guidedDrill] });
    await toGuidedEnd(r.user);
    // Founder change of Nov 30, 2026: the last Guided pick already lit the page.
    expect(energized()).toBe("true");
    r.advance(150 * 12);
    expect(energized()).toBe("true");

    await r.user.click(screen.getByRole("button", { name: FIXED.replayPathButton }));
    expect(energized()).toBe("false");
    expect(closed()).toBe(0);

    r.advance(REPLAY_STEP_MS * (shapes().length + 1));
    r.advance(150 * 12);
    expect(energized()).toBe("true");

    await r.user.click(screen.getByRole("button", { name: FIXED.backButton }));
    expect(energized()).toBe("false");
  });

  it("lights the page at once under reduced motion, with no Replay full path button", async () => {
    reduceMotion();
    const r = renderApp({ drills: [guidedDrill] });
    await toGuidedEnd(r.user);
    expect(energized()).toBe("true");
    expect(screen.queryByRole("button", { name: FIXED.replayPathButton })).toBeNull();
  });

  it("lights the page for a correct Timed result and not for a broken one", async () => {
    const first = renderApp();
    await toCorrectResult(first.user);
    first.advance(150 * 12);
    expect(energized()).toBe("true");
    first.unmount();
    const second = renderApp();
    await toBrokenResult(second.user);
    second.advance(150 * 12);
    expect(energized()).toBe("false");
  });
});

describe("Listen to full path", () => {
  it("is absent when the browser cannot speak", async () => {
    const r = renderApp({ drills: [guidedDrill], wrap: wrapWith(null) });
    await toGuidedEnd(r.user);
    expect(screen.queryByRole("button", { name: FIXED.listenPathButton })).toBeNull();
  });

  it("reads the whole path while Audio is Off, ending with the Answer line and the Citation line", async () => {
    const fake = fakeSpeech();
    const r = renderApp({ drills: [guidedDrill], wrap: wrapWith(fake.speech) });
    await r.user.click(screen.getByRole("switch", { name: FIXED.audioLabel }));
    fake.log.length = 0;
    await toGuidedEnd(r.user);
    expect(fake.log).toEqual([]);
    await r.user.click(screen.getByRole("button", { name: FIXED.listenPathButton }));
    expect(fake.log[0]).toBe("cancel");
    expect(fake.log.length).toBeGreaterThan(3);
    expect(fake.log.at(-2)).toBe(`speak:${speakable(`${FIXED.answerLabel}. ${guidedDrill.answer}`)}`);
    expect(fake.log.at(-1)).toBe(`speak:${speakable(`${FIXED.citationLabel}. ${guidedDrill.citation}`)}`);
  });

  it("is read again by Replay full path only while Audio is On", async () => {
    const fake = fakeSpeech();
    const r = renderApp({ drills: [guidedDrill], wrap: wrapWith(fake.speech) });
    await r.user.click(screen.getByRole("switch", { name: FIXED.audioLabel }));
    fake.log.length = 0;
    await toGuidedEnd(r.user);
    await r.user.click(screen.getByRole("button", { name: FIXED.replayPathButton }));
    expect(fake.log).toEqual([]);
    await act(async () => {
      await r.user.click(screen.getByRole("switch", { name: FIXED.audioLabel }));
    });
    fake.log.length = 0;
    await r.user.click(screen.getByRole("button", { name: FIXED.replayPathButton }));
    expect(fake.log[0]).toBe("cancel");
    expect(fake.log.at(-1)).toBe(`speak:${speakable(`${FIXED.citationLabel}. ${guidedDrill.citation}`)}`);
  });
});
