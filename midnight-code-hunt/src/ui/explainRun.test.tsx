// Uses fictional fixtures only. Not real NEC content.
// Master polish, Commit 6 (Dec 2, 2026), item A: Ghost Voltage explains what it clicks. The picks
// follow the talk, and five new founder lines say what each click is.
import { AudioProvider, type SpeechLike } from "@sentinel/ghost-voltage";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FIXTURE_DRILLS } from "../../test/fixtures/fixtureDrills";
import { GUIDED_FIXTURE_DRILLS } from "../../test/fixtures/guidedDrills";
import { guidedDrill, memoryStorage, modeButton, renderApp } from "../../test/support/appHarness";
import { countingClock, fakeSound, type FakeSound } from "../../test/support/resultHarness";
import { FIXED, PROSE } from "../copy/strings";
import { RUN_JOBS_QUIET_MS, RUN_LINE_QUIET_MS, lineOwners, rightPath } from "../logic/ghostRun";
import { availableMethods } from "../model/methods";
import type { DrillRecord, MethodId } from "../model/types";
import { ThemeProvider } from "./AppTheme";
import { SpanishTermsProvider } from "./SpanishTerms";

// The founder's new lines, word for word.
const METHOD_LINE = "This is Index Keyword Lookup. Start at the back of the book with a keyword.";
const KEYWORD_LINE = "Keyword found. The Index lists the rule under that word.";
const INDEX_LINE = "The Index entry gives the section number.";
const SECTION_LINE = "Now turn to that section in the book.";
const SECOND_LINE = "The second method is Table of Contents Lookup. It starts at the front, by chapter.";

/** The eleven lines of the run, in order. */
const ELEVEN = [
  PROSE.ghostRunStart,
  PROSE.ghostRunJobs,
  METHOD_LINE,
  KEYWORD_LINE,
  INDEX_LINE,
  SECTION_LINE,
  PROSE.ghostRunSpanish,
  PROSE.ghostRunThemes,
  SECOND_LINE,
  PROSE.ghostRunMid,
  PROSE.ghostRunEnd,
];
const NEW_LINES = [METHOD_LINE, KEYWORD_LINE, INDEX_LINE, SECTION_LINE, SECOND_LINE];

const runButton = () => document.querySelector<HTMLButtonElement>("button[data-run]");
const note = () => document.querySelector("[data-testid='ghost-note']");
const ring = () => document.querySelector<HTMLElement>("[data-ghost-aim]");
const closed = () => document.querySelectorAll("ol[data-rung] > li.tr-step[data-state='closed']").length;
const fullPath = () => screen.queryByRole("button", { name: FIXED.showFullPathButton });
const methodRadio = (method: MethodId) =>
  screen.getByRole("radio", { name: method === "toc" ? /Table of Contents Lookup/ : /Index Keyword Lookup/ });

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
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function setup(drill: DrillRecord, withVoice: boolean, method?: MethodId) {
  const clock = countingClock();
  const sound = fakeSound();
  const voice = controlledVoice();
  const app = renderApp({ drills: [drill], clock, wrap: wrapWith(withVoice ? voice.speech : null, sound) });
  await app.user.click(modeButton(FIXED.modeGuided, drill.def.label));
  if (method !== undefined && method !== "index") await app.user.click(methodRadio(method));
  voice.finish();
  voice.log.length = 0;
  return { ...app, clock, sound, voice };
}

type Event = { t: number; kind: "line"; text: string } | { t: number; kind: "pick"; n: number };

interface Trace {
  events: Event[];
  /** The ring's step group whenever a ring was first seen for a new aim, with the time. */
  rings: { t: number; group: string | null; line: string }[];
  end: number;
  voice: ReturnType<typeof controlledVoice>;
  clock: ReturnType<typeof countingClock>;
}

/**
 * Runs the whole run in 50 ms steps. With a voice, each line is finished speakMs after it began.
 * Without one (Audio Off), the lines are read from the bubble.
 */
async function trace(drill: DrillRecord, withVoice: boolean, speakMs = 1000, method?: MethodId): Promise<Trace> {
  const { user, advance, voice, clock } = await setup(drill, withVoice, method);
  await user.click(runButton()!);
  const events: Event[] = [];
  const rings: Trace["rings"] = [];
  let t = 0;
  let lastNote = note()?.textContent ?? "";
  if (lastNote !== "") events.push({ t, kind: "line", text: lastNote });
  let picks = closed();
  let spoken = voice.spoken().length;
  let spokeAt = 0;
  let lastRing: string | null = null;
  for (; t < 400000 && fullPath() === null; ) {
    advance(50);
    t += 50;
    const n = note()?.textContent ?? "";
    if (n !== lastNote) {
      lastNote = n;
      events.push({ t, kind: "line", text: n });
    }
    if (closed() !== picks) {
      picks = closed();
      events.push({ t, kind: "pick", n: picks });
    }
    const r = ring();
    const rg = r === null ? null : (r.closest("[role='group']")?.getAttribute("aria-label") ?? null);
    const key = r === null ? null : `${rg}|${r.textContent}|${picks}`;
    if (key !== lastRing) {
      lastRing = key;
      if (r !== null) rings.push({ t, group: rg, line: lastNote });
    }
    if (withVoice) {
      if (voice.spoken().length !== spoken) {
        spoken = voice.spoken().length;
        spokeAt = t;
      } else if (t - spokeAt >= speakMs) voice.finish();
    }
  }
  expect(fullPath()).not.toBeNull();
  // The end line follows the lit path after a short beat.
  for (let i = 0; i < 40; i += 1) {
    advance(50);
    t += 50;
    const n = note()?.textContent ?? "";
    if (n !== lastNote) {
      lastNote = n;
      events.push({ t, kind: "line", text: n });
    }
  }
  return { events, rings, end: t, voice, clock };
}

const lineAt = (tr: Trace, text: string) => tr.events.find((e) => e.kind === "line" && e.text === text) as
  | { t: number; kind: "line"; text: string }
  | undefined;
const pickAt = (tr: Trace, n: number) => tr.events.find((e) => e.kind === "pick" && e.n === n) as
  | { t: number; kind: "pick"; n: number }
  | undefined;
const lastLineBefore = (tr: Trace, t: number) =>
  [...tr.events].filter((e) => e.kind === "line" && e.t <= t).at(-1) as { text: string } | undefined;

describe("the five new lines", () => {
  it("are the founder's words, in PROSE", { timeout: 120000 }, () => {
    expect(PROSE.ghostRunMethod).toBe(METHOD_LINE);
    expect(PROSE.ghostRunKeyword).toBe(KEYWORD_LINE);
    expect(PROSE.ghostRunIndex).toBe(INDEX_LINE);
    expect(PROSE.ghostRunSection).toBe(SECTION_LINE);
    expect(PROSE.ghostRunSecond).toBe(SECOND_LINE);
  });
});

describe("the picks follow the talk (Audio On)", () => {
  const method = availableMethods(guidedDrill)[0]!;
  const path = rightPath(guidedDrill, method);
  const owners = lineOwners(path, 0);

  it("says the eleven lines in order, none cut by the next", { timeout: 120000 }, async () => {
    const tr = await trace(guidedDrill, true);
    expect(tr.voice.spoken()).toEqual(ELEVEN);
    expect(tr.voice.cutIn.filter((t) => ELEVEN.includes(t))).toEqual([]);
    expect(tr.voice.log).not.toContain("CUT");
    expect(tr.clock.active()).toBe(0);
  });

  it("makes no pick during the start line or the jobs line", { timeout: 120000 }, async () => {
    const tr = await trace(guidedDrill, true);
    const methodStart = lineAt(tr, METHOD_LINE)!.t;
    const firstPick = tr.events.find((e) => e.kind === "pick")!;
    expect(firstPick.t).toBeGreaterThan(methodStart);
  });

  it("rings the Keyword option during the method line and picks it when that line is finished", { timeout: 120000 }, async () => {
    const tr = await trace(guidedDrill, true, 1000);
    const methodStart = lineAt(tr, METHOD_LINE)!.t;
    const ringed = tr.rings.find((r) => r.line === METHOD_LINE);
    expect(ringed?.group).toBe(FIXED.stepKeyword);
    const keywordPick = pickAt(tr, owners.keyword! + 1)!;
    expect(keywordPick.t).toBeGreaterThanOrEqual(methodStart + 1000);
  });

  it("starts each of the Keyword, Index and Section lines as its contact closes, and makes the next pick only after that line is finished", { timeout: 120000 }, async () => {
    const speakMs = 1000;
    const tr = await trace(guidedDrill, true, speakMs);
    const k = pickAt(tr, owners.keyword! + 1)!;
    const kLine = lineAt(tr, KEYWORD_LINE)!;
    expect(kLine.t - k.t).toBeGreaterThanOrEqual(0);
    expect(kLine.t - k.t).toBeLessThanOrEqual(100);
    const firstIndex = path.findIndex((p) => p.label === "index");
    const indexFirst = pickAt(tr, firstIndex + 1)!;
    expect(indexFirst.t).toBeGreaterThanOrEqual(kLine.t + speakMs);
    const i = pickAt(tr, owners.index! + 1)!;
    const iLine = lineAt(tr, INDEX_LINE)!;
    expect(iLine.t - i.t).toBeGreaterThanOrEqual(0);
    expect(iLine.t - i.t).toBeLessThanOrEqual(100);
    const c = pickAt(tr, owners.section! + 1)!;
    expect(c.t).toBeGreaterThanOrEqual(iLine.t + speakMs);
    const cLine = lineAt(tr, SECTION_LINE)!;
    expect(cLine.t - c.t).toBeGreaterThanOrEqual(0);
    expect(cLine.t - c.t).toBeLessThanOrEqual(100);
    // The picks after the Section pick and before the last wait for the Section line to be finished.
    for (let n = owners.section! + 2; n <= path.length - 1; n += 1) {
      expect(pickAt(tr, n)!.t).toBeGreaterThanOrEqual(cLine.t + speakMs);
    }
  });

  it("clicks nothing during the second-method line and keeps Index Keyword Lookup", { timeout: 120000 }, async () => {
    const tr = await trace(guidedDrill, true);
    const second = lineAt(tr, SECOND_LINE)!;
    const mid = lineAt(tr, PROSE.ghostRunMid)!;
    expect(tr.events.filter((e) => e.kind === "pick" && e.t > second.t && e.t <= mid.t)).toEqual([]);
    expect(methodRadio("index")).toBeChecked();
  });

  it("makes the last right pick after the middle line, and the end line last", { timeout: 120000 }, async () => {
    const tr = await trace(guidedDrill, true);
    const mid = lineAt(tr, PROSE.ghostRunMid)!;
    expect(pickAt(tr, path.length)!.t).toBeGreaterThan(mid.t);
    expect(pickAt(tr, path.length - 1)!.t).toBeLessThan(lineAt(tr, PROSE.ghostRunSpanish)!.t);
    expect(tr.events.filter((e) => e.kind === "line").at(-1)).toMatchObject({ text: PROSE.ghostRunEnd });
  });
});

describe("with Audio Off", () => {
  it("keeps each new line at least 2500 ms and the jobs line at least 5000 ms before the next pick or line", { timeout: 120000 }, async () => {
    const tr = await trace(guidedDrill, false);
    expect(RUN_LINE_QUIET_MS).toBe(2500);
    expect(RUN_JOBS_QUIET_MS).toBe(5000);
    const lines = tr.events.filter((e) => e.kind === "line") as { t: number; text: string }[];
    expect(lines.map((l) => l.text).filter((x) => ELEVEN.includes(x))).toEqual(ELEVEN);
    for (const text of NEW_LINES) {
      const start = lineAt(tr, text)!.t;
      const next = tr.events.find((e) => e.t > start && (e.kind === "pick" || e.text !== text));
      expect(next).toBeDefined();
      expect(next!.t - start).toBeGreaterThanOrEqual(2500);
    }
    const jobs = lineAt(tr, PROSE.ghostRunJobs)!.t;
    const afterJobs = tr.events.find((e) => e.t > jobs && (e.kind === "pick" || e.text !== PROSE.ghostRunJobs))!;
    expect(afterJobs.t - jobs).toBeGreaterThanOrEqual(5000);
    expect(tr.events.find((e) => e.kind === "pick")!.t).toBeGreaterThan(lineAt(tr, METHOD_LINE)!.t);
  });
});

describe("a click or a key press stops the run during each new line", () => {
  it.each(NEW_LINES.flatMap((text) => (["pointer", "key"] as const).map((how) => [text, how] as const)))(
    "%s then %s",
    { timeout: 120000 },
    async (text, how) => {
      const { user, advance, clock, voice } = await setup(guidedDrill, true);
      await user.click(runButton()!);
      let guardMs = 0;
      let said = voice.spoken().length;
      let spokeAt = 0;
      while (note()?.textContent !== text && guardMs < 300000) {
        advance(50);
        guardMs += 50;
        if (voice.spoken().length !== said) {
          said = voice.spoken().length;
          spokeAt = guardMs;
        } else if (guardMs - spokeAt >= 800) voice.finish();
      }
      expect(note()!.textContent).toBe(text);
      advance(100);
      const before = closed();
      if (how === "pointer") fireEvent.pointerDown(document.body);
      else fireEvent.keyDown(document.body, { key: "a" });
      expect(runButton()!.textContent).toBe(FIXED.watchGhostButton);
      expect(voice.log.at(-1)).toBe("CUT");
      expect(clock.active()).toBe(0);
      for (let i = 0; i < 1200; i += 1) advance(50);
      expect(closed()).toBe(before);
      expect(ring()).toBeNull();
      expect(voice.spoken().at(-1)).toBe(text);
    },
  );
});

describe("the run holds for every drill and Method", () => {
  const cases = [...FIXTURE_DRILLS, ...GUIDED_FIXTURE_DRILLS].flatMap((d) =>
    availableMethods(d).map((m) => [d.def.id, m, d] as const),
  );
  it.each(cases)(
    "%s with %s: eleven lines in order, no pick before the method line, picks in path order, last pick after the middle line",
    async (_id, method, drill) => {
      const tr = await trace(drill, true, 600, method);
      expect(tr.voice.spoken()).toEqual(ELEVEN);
      expect(tr.voice.cutIn.filter((t) => ELEVEN.includes(t))).toEqual([]);
      const path = rightPath(drill, method);
      const picks = tr.events.filter((e) => e.kind === "pick") as { t: number; n: number }[];
      expect(picks.map((p) => p.n)).toEqual(path.map((_, i) => i + 1));
      expect(picks[0]!.t).toBeGreaterThan(lineAt(tr, METHOD_LINE)!.t);
      expect(picks.at(-1)!.t).toBeGreaterThan(lineAt(tr, PROSE.ghostRunMid)!.t);
      // Every pick but the last is made before the Spanish line starts.
      for (const p of picks.slice(0, -1)) expect(p.t).toBeLessThanOrEqual(lineAt(tr, PROSE.ghostRunSpanish)!.t);
      // No pick is made while a line is still being said: a pick comes at least the line's own
      // speaking time after the line before it began, unless that line began at this very pick.
      for (const p of picks) {
        const line = lastLineBefore(tr, p.t - 1);
        const start = lineAt(tr, line!.text)!.t;
        if (line!.text === PROSE.ghostRunMid || line!.text === PROSE.ghostRunEnd) continue;
        expect(p.t - start, `${line!.text} before pick ${p.n}`).toBeGreaterThanOrEqual(600);
      }
      expect(methodRadio(method)).toBeChecked();
    },
    120000,
  );
});
