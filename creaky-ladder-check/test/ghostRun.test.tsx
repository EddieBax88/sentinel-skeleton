// Master polish, Commit 5 (Dec 2, 2026): Ghost Voltage and its run on the pack. Timers are fake, so a run takes no real time.
// The tests send events with fireEvent: user-event waits on real timers.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import { FIXED } from "../src/copy/strings";
import { firstCheckedDrill, rightPicks } from "../src/logic/pack";
import {
  RUN_AIM_MS,
  RUN_FIRST_PICK_MS,
  RUN_LINE_QUIET_MS,
  RUN_PICK_GAP_MS,
  RUN_QUIET_MS,
  RUN_WRONG_GAP_MS,
  planPicks,
  plannedMs,
} from "../src/logic/ghostRun";
import { WRONG_PICK_LINES, resetWrongPickLines } from "../src/logic/wrongPickLine";

const START = "I float, so I need no ladder. You do. Watch me find the rule in the index.";
const ASK = "Somebody has to check this ladder for defects. OSHA says who.";
const PATH = "Keyword, index entry, section, paragraph. Each pick narrows it down.";
const HELLO = "I'm Ghost Voltage. New rule book, same ghost.";
const END = "Rule found. The kit did not change. Only the book did.";

class FakeUtterance {
  text: string;
  voice: unknown = null;
  lang = "";
  rate = 1;
  constructor(text: string) {
    this.text = text;
  }
}

interface Voice {
  spoken: string[];
  /** The time each line was spoken, and whether the voice was still busy then. */
  at: Array<{ text: string; time: number; busyBefore: boolean }>;
  cancels: number;
  endsAt: number;
  forever: boolean;
}

/** Installs a fake browser voice. `ms` is how long each line takes; `forever` never ends. */
function voice(ms: number, forever = false): Voice {
  const v: Voice = { spoken: [], at: [], cancels: 0, endsAt: 0, forever };
  const synth = {
    speak(u: { text: string }) {
      v.at.push({ text: u.text, time: Date.now(), busyBefore: v.forever || Date.now() < v.endsAt });
      v.spoken.push(u.text);
      v.endsAt = Date.now() + ms;
    },
    cancel() {
      v.cancels += 1;
      v.endsAt = 0;
    },
    getVoices: () => [],
    get speaking() {
      return v.forever || Date.now() < v.endsAt;
    },
    pending: false,
  };
  Object.defineProperty(window, "speechSynthesis", { configurable: true, value: synth });
  return v;
}

function motion(reduced: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    onchange: null,
    dispatchEvent: () => false,
  }));
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("SpeechSynthesisUtterance", FakeUtterance);
  window.localStorage.clear();
  document.documentElement.setAttribute("data-theme", "dark");
  resetWrongPickLines();
  motion(true);
});

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(window, "speechSynthesis");
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const watch = () => screen.getByRole("button", { name: FIXED.watchGhostButton });
const stopButton = () => screen.queryByRole("button", { name: FIXED.letMeTryButton });
const bubble = () => screen.getByTestId("ghost-bubble").textContent;
const closed = () => document.querySelectorAll('[data-state="closed"]').length;
const lit = () => document.querySelector(".tr-rung")?.getAttribute("data-lit") === "true";
const wrongText = () => document.querySelector(".clc-wrong")?.textContent ?? "";
const aimed = () => document.querySelector("[data-ghost-aim]") !== null;
const over = () => stopButton() === null && screen.queryByRole("region", { name: "Result" }) !== null;

function advance(ms: number) {
  for (let left = ms; left > 0; left -= 100) act(() => void vi.advanceTimersByTime(Math.min(100, left)));
}

interface Sample {
  t: number;
  bubble: string;
  closed: number;
  wrong: string;
  aim: boolean;
  running: boolean;
}

function sample(t: number): Sample {
  return { t, bubble: bubble() ?? "", closed: closed(), wrong: wrongText(), aim: aimed(), running: stopButton() !== null };
}

/** Advances 100 ms at a time from the click and records what is on screen at each look. */
function record(until: () => boolean, maxMs = 90000): Sample[] {
  const out: Sample[] = [sample(0)];
  let t = 0;
  while (!until() && t < maxMs) {
    advance(100);
    t += 100;
    out.push(sample(t));
  }
  expect(until()).toBe(true);
  return out;
}

/** The time each count of closed contacts was first seen. */
const pickTimes = (s: Sample[]) => [1, 2, 3, 4, 5].map((n) => s.find((x) => x.closed >= n)!.t);
const firstSeen = (s: Sample[], text: string) => s.find((x) => x.bubble === text)?.t;
const lastSeen = (s: Sample[], text: string) => [...s].reverse().find((x) => x.bubble === text)?.t;

function startRun() {
  render(<App />);
  fireEvent.click(watch());
}

/** Finishes the open drill by hand: every pick that is not yet made, in order. */
function finishByHand() {
  const rights = rightPicks(firstCheckedDrill()!);
  for (const value of rights.slice(closed())) {
    const button = [...document.querySelectorAll<HTMLButtonElement>(".clc-row button")].find((b) =>
      b.textContent!.startsWith(value),
    )!;
    fireEvent.click(button);
  }
}

describe("the first screen", () => {
  it("shows Ghost Voltage's hello line and one primary button, Watch Ghost run it, and speaks nothing", { timeout: 120000 }, () => {
    const v = voice(1000);
    const { container } = render(<App />);
    expect(bubble()).toBe(HELLO);
    expect(container.querySelectorAll(".clc-watch")).toHaveLength(1);
    expect(watch()).toBe(container.querySelector(".clc-watch"));
    expect(watch().compareDocumentPosition(screen.getByTestId("ghost-bubble")) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
    expect(container.querySelector(".gv-name")?.textContent).toBe("Ghost Voltage");
    advance(10000);
    expect(v.spoken).toEqual([]);
  });

  it("speaks nothing when a drill is worked by hand, and shows the end line at the end", () => {
    const v = voice(1000);
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: firstCheckedDrill()!.def.label }));
    expect(bubble()).toBe(HELLO);
    expect(stopButton()).toBeNull();
    fireEvent.click([...document.querySelectorAll<HTMLButtonElement>(".clc-row button")].find((b) => b.textContent === "Scaffolds")!);
    expect(wrongText()).toContain("That is not it.");
    finishByHand();
    expect(lit()).toBe(true);
    expect(bubble()).toBe(END);
    advance(20000);
    expect(v.spoken).toEqual([]);
  });
});

describe("the run", () => {
  it("opens the first checked drill, says the start, ask, path and end lines in order, and none is cut", { timeout: 120000 }, () => {
    const v = voice(2000);
    startRun();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(firstCheckedDrill()!.def.label);
    expect(bubble()).toBe(START);
    expect(stopButton()).not.toBeNull();
    expect(v.spoken).toEqual([START]);
    const s = record(over);
    expect(v.spoken).toEqual([START, ASK, PATH, END]);
    expect(v.at.every((x) => !x.busyBefore)).toBe(true);
    expect(bubble()).toBe(END);
    expect(lit()).toBe(true);
    expect(closed()).toBe(5);
    expect(firstSeen(s, START)).toBe(0);
    expect(lastSeen(s, START)!).toBeLessThan(firstSeen(s, ASK)!);
    expect(lastSeen(s, ASK)!).toBeLessThan(firstSeen(s, PATH)!);
    expect(lastSeen(s, PATH)!).toBeLessThan(firstSeen(s, END)!);
  });

  it("makes no pick and shows no ring during the start line, and counts the first pick from the start of the ask line", { timeout: 120000 }, () => {
    startRun();
    const s = record(over);
    const askAt = firstSeen(s, ASK)!;
    const before = s.filter((x) => x.t < askAt);
    expect(before.length).toBeGreaterThan(10);
    for (const x of before) {
      expect(x.closed).toBe(0);
      expect(x.aim).toBe(false);
      expect(x.wrong).toBe("");
    }
    expect(RUN_FIRST_PICK_MS).toBe(1500);
    expect(pickTimes(s)[0]! - askAt).toBeGreaterThanOrEqual(RUN_FIRST_PICK_MS);
    expect(pickTimes(s)[0]! - askAt).toBeLessThanOrEqual(RUN_FIRST_PICK_MS + 100);
  });

  it("starts the path line when the ask line is finished, while the picks go on, and holds the last pick for it", { timeout: 120000 }, () => {
    startRun();
    const s = record(over);
    const pathAt = firstSeen(s, PATH)!;
    expect(pathAt).toBeGreaterThan(lastSeen(s, ASK)!);
    const times = pickTimes(s);
    // The path line shows while the first pick is made, and the last pick comes only after it has left the bubble.
    expect(times[0]!).toBeLessThan(lastSeen(s, PATH)!);
    expect(times[4]!).toBeGreaterThan(lastSeen(s, PATH)!);
  });

  it("makes the wrong pick on purpose at the second contact, shows the pack's wrong-pick line, then every right pick", { timeout: 120000 }, () => {
    startRun();
    const s = record(over);
    const wrongAt = s.find((x) => x.wrong.includes(WRONG_PICK_LINES[0]!))!;
    expect(wrongAt.wrong).toContain(FIXED.wrongPick);
    expect(wrongAt.closed).toBe(1);
    const times = pickTimes(s);
    expect(wrongAt.t).toBeGreaterThan(times[0]!);
    expect(wrongAt.t).toBeLessThan(times[1]!);
    expect(s.filter((x) => x.wrong.includes("That is not it.") && x.closed >= 2)).toHaveLength(0);
    expect(closed()).toBe(5);
    expect(lit()).toBe(true);
  });

  it("times the ring and the picks: the first pick 1,500 ms after the ask line starts, picks 1,400 ms apart, 1,600 ms after the wrong pick", { timeout: 120000 }, () => {
    startRun();
    const s = record(over);
    const times = pickTimes(s);
    expect(times[0]!).toBeGreaterThanOrEqual(firstSeen(s, ASK)! + RUN_FIRST_PICK_MS);
    const wrongAt = s.find((x) => x.wrong.includes("That is not it."))!.t;
    expect(wrongAt - times[0]!).toBe(RUN_PICK_GAP_MS);
    expect(times[1]! - wrongAt).toBe(RUN_WRONG_GAP_MS);
    expect(times[2]! - times[1]!).toBe(RUN_PICK_GAP_MS);
    expect(times[3]! - times[2]!).toBe(RUN_PICK_GAP_MS);
    // Each right pick is marked by the ring for about 800 ms before it.
    for (const t of times) {
      const ringed = s.filter((x) => x.aim && x.t < t && x.t >= t - RUN_AIM_MS - 100);
      expect(ringed.length).toBeGreaterThanOrEqual(RUN_AIM_MS / 100 - 1);
    }
    expect(RUN_AIM_MS).toBe(800);
  });

  it("with Audio quiet (no voice) keeps the start line at least 5,000 ms and the ask and path lines at least 2,500 ms each", { timeout: 120000 }, () => {
    startRun();
    const s = record(over);
    expect(RUN_QUIET_MS).toBe(5000);
    expect(RUN_LINE_QUIET_MS).toBe(2500);
    expect(lastSeen(s, START)! + 100 - firstSeen(s, START)!).toBeGreaterThanOrEqual(5000);
    expect(lastSeen(s, ASK)! + 100 - firstSeen(s, ASK)!).toBeGreaterThanOrEqual(2500);
    expect(lastSeen(s, PATH)! + 100 - firstSeen(s, PATH)!).toBeGreaterThanOrEqual(2500);
    expect(lastSeen(s, PATH)!).toBeLessThan(pickTimes(s)[4]!);
  });

  it("with Audio turned Off keeps the same times and speaks nothing", { timeout: 120000 }, () => {
    const v = voice(1000);
    render(<App />);
    fireEvent.click(screen.getByRole("switch"));
    fireEvent.click(watch());
    const s = record(over);
    expect(lastSeen(s, START)! + 100 - firstSeen(s, START)!).toBeGreaterThanOrEqual(5000);
    expect(lastSeen(s, ASK)! + 100 - firstSeen(s, ASK)!).toBeGreaterThanOrEqual(2500);
    expect(lastSeen(s, PATH)! + 100 - firstSeen(s, PATH)!).toBeGreaterThanOrEqual(2500);
    expect(v.spoken).toEqual([]);
  });

  it("holds the last pick until the voice has finished the path line", { timeout: 120000 }, () => {
    const v = voice(11000);
    startRun();
    const s = record(over);
    const last = pickTimes(s)[4]!;
    // The voice takes 11,000 ms for the start line; the ask and path lines end after twice their planned time.
    expect(last).toBeGreaterThan(11000 + 2 * plannedMs(ASK) + 2 * plannedMs(PATH));
    expect(lastSeen(s, PATH)!).toBeLessThan(last);
    expect(v.spoken).toEqual([START, ASK, PATH, END]);
    expect(v.at[3]!.busyBefore).toBe(false);
  });

  it("is not stalled by a voice that never ends: each line lasts twice its planned time, then the run goes on", { timeout: 120000 }, () => {
    const v = voice(1000, true);
    startRun();
    const s = record(over);
    // 17 words (7,650 ms planned), 11 words, and 10 words: each line is left after twice its planned time.
    expect(plannedMs(START)).toBe(7650);
    const total = 2 * (plannedMs(START) + plannedMs(ASK) + plannedMs(PATH));
    const last = pickTimes(s)[4]!;
    expect(last).toBeGreaterThanOrEqual(total + RUN_AIM_MS);
    expect(last).toBeLessThanOrEqual(total + RUN_AIM_MS + 200);
    expect(lit()).toBe(true);
    expect(v.spoken[0]).toBe(START);
  });

  it("works under reduced motion and when motion is allowed", { timeout: 120000 }, () => {
    startRun();
    record(over);
    expect(lit()).toBe(true);
    cleanup();
    motion(false);
    startRun();
    record(over);
    expect(lit()).toBe(true);
    expect(bubble()).toBe(END);
  });

  it("uses the moods happy while it goes, sass after the wrong pick, then proud at the lit end", { timeout: 120000 }, () => {
    startRun();
    const mood = () => document.querySelector(".gv-say")!.getAttribute("data-mood");
    expect(mood()).toBe("happy");
    const seen = new Set<string | null>();
    let t = 0;
    while (!over() && t < 60000) {
      advance(100);
      t += 100;
      seen.add(mood());
    }
    expect(seen.has("sass")).toBe(true);
    expect(seen.has("happy")).toBe(true);
    expect(mood()).toBe("proud");
  });
});

describe("stopping the run", () => {
  const cases: Array<[string, () => void]> = [
    ["a click", () => fireEvent.pointerDown(document.body)],
    ["a key press", () => fireEvent.keyDown(document.body, { key: "a" })],
  ];
  const moments: Array<[string, () => void]> = [
    ["during the start line", () => advance(300)],
    ["during the ask line", () => {
      record(() => bubble() === ASK);
      advance(300);
    }],
    ["during the path line", () => {
      record(() => bubble() === PATH);
      advance(300);
    }],
    ["between picks", () => {
      const s = record(() => closed() >= 2);
      expect(s.length).toBeGreaterThan(1);
      advance(200);
    }],
  ];

  for (const [how, press] of cases) {
    for (const [when, getThere] of moments) {
      it(`stops at once on ${how} ${when}, stops the voice, and leaves the drill to finish by hand`, { timeout: 120000 }, () => {
        const v = voice(3000);
        startRun();
        getThere();
        const before = closed();
        const cancels = v.cancels;
        const said = [...v.spoken];
        press();
        expect(stopButton()).toBeNull();
        expect(v.cancels).toBeGreaterThan(cancels);
        expect(bubble()).toBe(HELLO);
        expect(document.querySelector("[data-ghost-aim]")).toBeNull();
        advance(60000);
        expect(closed()).toBe(before);
        expect(v.spoken).toEqual(said);
        expect(screen.queryByRole("region", { name: "Result" })).toBeNull();
        finishByHand();
        expect(lit()).toBe(true);
        expect(bubble()).toBe(END);
        expect(v.spoken).toEqual(said);
      });
    }
  }

  it("is stopped by the Let me try it button", { timeout: 120000 }, () => {
    const v = voice(3000);
    startRun();
    advance(2000);
    const button = stopButton()!;
    fireEvent.pointerDown(button);
    expect(stopButton()).not.toBeNull();
    fireEvent.click(button);
    expect(stopButton()).toBeNull();
    expect(bubble()).toBe(HELLO);
    advance(30000);
    expect(v.spoken).toEqual([START]);
  });

  it("is stopped by a key other than Enter and Space with the focus on the run button", { timeout: 120000 }, () => {
    startRun();
    advance(1000);
    const button = stopButton()!;
    expect(document.activeElement).toBe(button);
    fireEvent.keyDown(button, { key: "Escape" });
    expect(stopButton()).toBeNull();
    const closedNow = closed();
    advance(30000);
    expect(closed()).toBe(closedNow);
  });

  it("is stopped once by Enter on the run button and does not start again", { timeout: 120000 }, () => {
    const v = voice(3000);
    startRun();
    advance(1000);
    const button = stopButton()!;
    fireEvent.keyDown(button, { key: "Enter" });
    expect(stopButton()).not.toBeNull();
    fireEvent.click(button);
    fireEvent.keyUp(button, { key: "Enter" });
    expect(stopButton()).toBeNull();
    advance(30000);
    expect(stopButton()).toBeNull();
    expect(v.spoken).toEqual([START]);
  });

  it("goes back to the first screen on Back with the voice quiet and no run left", { timeout: 120000 }, () => {
    startRun();
    advance(500);
    fireEvent.pointerDown(screen.getByRole("button", { name: FIXED.backButton }));
    fireEvent.click(screen.getByRole("button", { name: FIXED.backButton }));
    expect(watch()).toBeInTheDocument();
    expect(bubble()).toBe(HELLO);
    advance(30000);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(FIXED.firstHeadline);
  });
});

describe("the drill the run plays", () => {
  it("is the first checked drill, ladder-inspection, which the ask line is about", { timeout: 120000 }, () => {
    expect(firstCheckedDrill()!.def.id).toBe("ladder-inspection");
    startRun();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(firstCheckedDrill()!.def.label);
    expect(ASK).toBe(FIXED.ghostRunAsk);
  });
});

describe("the plan", () => {
  it("has the wrong pick on purpose just before the right pick of the second contact", () => {
    const drill = firstCheckedDrill()!;
    const plan = planPicks(drill);
    expect(plan.filter((p) => !p.right)).toHaveLength(1);
    expect(plan[2]).toEqual({ value: plan[2]!.value, right: true });
    expect(plan[1]!.right).toBe(false);
    expect(plan.filter((p) => p.right).map((p) => p.value)).toEqual(rightPicks(drill));
  });
});
