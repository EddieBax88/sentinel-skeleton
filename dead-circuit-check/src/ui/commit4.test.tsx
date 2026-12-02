// Master polish, Commit 4 (Dec 2, 2026): the two new lines in the run, and Ghost Voltage on the first screen.
// Timers are fake, so the whole run takes no real time.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App, shippedEntries } from "../App";
import { FIXED, PROSE } from "../copy/strings";
import { RUN_LONG_QUIET_MS } from "../logic/ghostRun";
import { ThemeProvider } from "./ThemeProvider";

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

// The run's lines in order (Commit 7): start, help, find, look, math, Kiro, pick, end.
const LINES = [
  "Hello, judges. I'm Ghost Voltage, an electrician with no hands. Watch me work a box fill.",
  "Box fill is how many wires fit in one box. This app shows where each number comes from in the book.",
  "First, find the rule. Same lookup as Midnight Code Hunt.",
  "Next, look up how much space each wire takes.",
  "Now add up the total space needed. Typing is hard with no fingers.",
  "Kiro built this from specs, steering, and hooks. I walk through walls, and I still cannot get past the commit gate.",
  "Last, pick the smallest box that holds them all.",
  "Lights on. That one checks out.",
];

class FakeUtterance {
  text: string;
  voice: unknown = null;
  lang = "";
  rate = 1;
  constructor(text: string) {
    this.text = text;
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("SpeechSynthesisUtterance", FakeUtterance);
  window.localStorage.clear();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const app = () => render(<ThemeProvider><App entries={shippedEntries()} buildMode="test" /></ThemeProvider>);
const watch = () => screen.getByRole("button", { name: FIXED.watchGhostButton });
const stopButton = () => screen.queryByRole("button", { name: FIXED.letMeTryButton });
const heading = () => document.querySelector("h2[data-stage-index]")?.textContent ?? null;
const atEnd = () => screen.queryByRole("heading", { level: 2, name: "Your path" }) !== null;
const bubble = () => screen.queryByTestId("step-ghost-run-line")?.textContent ?? null;

function advance(ms: number) {
  for (let left = ms; left > 0; left -= 100) act(() => void vi.advanceTimersByTime(Math.min(100, left)));
}

/** Steps 100 ms at a time and records, for each run line, when it first showed and the Stage heading at each look. */
function watchRun(done: () => boolean, maxMs = 120000) {
  const first = new Map<string, number>();
  const last = new Map<string, number>();
  const headings = new Map<string, Set<string>>();
  let t = 0;
  while (!done() && t < maxMs) {
    advance(100);
    t += 100;
    const line = bubble();
    if (line !== null) {
      if (!first.has(line)) first.set(line, t);
      last.set(line, t);
      const set = headings.get(line) ?? new Set<string>();
      set.add(heading() ?? "");
      headings.set(line, set);
    }
  }
  expect(done()).toBe(true);
  return { first, last, headings };
}

describe("the run's lines (item B)", () => {
  it("holds the founder's lines word for word", () => {
    expect(PROSE.ghostDemoStart).toBe(LINES[0]);
    expect(PROSE.ghostDemoHelp).toBe(LINES[1]);
    expect(PROSE.ghostDemoFind).toBe(LINES[2]);
    expect(PROSE.ghostDemoLook).toBe(LINES[3]);
    expect(PROSE.ghostDemoMath).toBe(LINES[4]);
    expect(PROSE.ghostDemoKiro).toBe(LINES[5]);
    expect(PROSE.ghostDemoPick).toBe(LINES[6]);
    expect(PROSE.ghostEnd).toBe(LINES[7]);
    expect("ghostDemoSkeleton" in PROSE).toBe(false);
  });

  it("shows the lines in order with Audio quiet, none cut, and each one for its least time", { timeout: 120000 }, () => {
    app();
    fireEvent.click(watch());
    const { first, last, headings } = watchRun(atEnd);
    const order = [...first.entries()].sort((a, b) => a[1] - b[1]).map(([line]) => line);
    expect(order).toEqual(LINES.slice(0, 7));
    // The help line and the Kiro line stay at least 5,000 ms; the find, look, math and pick lines at least 2,500 ms.
    const least = new Map<string, number>([
      [LINES[1]!, RUN_LONG_QUIET_MS],
      [LINES[2]!, 2500],
      [LINES[3]!, 2500],
      [LINES[4]!, 2500],
      [LINES[5]!, RUN_LONG_QUIET_MS],
      [LINES[6]!, 2500],
    ]);
    for (const [line, ms] of least) {
      const next = order[order.indexOf(line) + 1];
      const gone = next === undefined ? last.get(line)! + 100 : first.get(next)!;
      expect(gone - first.get(line)!, line).toBeGreaterThanOrEqual(ms);
    }
    // No line starts before the one before it has left the bubble.
    for (let i = 1; i < 7; i += 1) expect(first.get(order[i]!)!).toBeGreaterThan(last.get(order[i - 1]!)!);
    expect(RUN_LONG_QUIET_MS).toBe(5000);
    // The talk leads the work: each Stage line comes as its Stage is open.
    expect([...headings.get(PROSE.ghostDemoHelp)!]).toEqual(["Find the rule"]);
    expect([...headings.get(PROSE.ghostDemoFind)!]).toContain("Find the rule");
    expect([...headings.get(PROSE.ghostDemoLook)!]).toEqual(["Look up the value"]);
    expect([...headings.get(PROSE.ghostDemoMath)!]).toEqual(["Do the math"]);
    // The Kiro line starts when the math line is finished: it does not wait for Pick the size.
    expect([...headings.get(PROSE.ghostDemoKiro)!][0]).toBe("Do the math");
    expect([...headings.get(PROSE.ghostDemoPick)!]).toEqual(["Pick the size"]);
    expect(atEnd()).toBe(true);
  });

  it("makes no pick during the start line or the help line", { timeout: 120000 }, () => {
    app();
    fireEvent.click(watch());
    const accepted = () => document.querySelectorAll("[data-testid='stage-progress'][data-status='accepted']").length;
    watchRun(() => bubble() === PROSE.ghostDemoFind);
    expect(accepted()).toBe(0);
    expect(document.querySelector("[data-aim]")).toBeNull();
  });

  // The voiced order of the eight spoken lines, with no cut, is pinned in judgeDemo.test.tsx.
  it("holds the size pick until the pick line has left the bubble", { timeout: 120000 }, () => {
    app();
    fireEvent.click(watch());
    watchRun(() => bubble() === PROSE.ghostDemoPick);
    expect(heading()).toBe("Pick the size");
    advance(2500 - 1000);
    expect(bubble()).toBe(PROSE.ghostDemoPick);
    expect(atEnd()).toBe(false);
    watchRun(atEnd);
  });

  it.each([
    ["a click", PROSE.ghostDemoHelp, () => fireEvent.pointerDown(document.body)],
    ["a key press", PROSE.ghostDemoHelp, () => fireEvent.keyDown(document.body, { key: "a" })],
    ["a click", PROSE.ghostDemoPick, () => fireEvent.pointerDown(document.body)],
    ["a key press", PROSE.ghostDemoPick, () => fireEvent.keyDown(document.body, { key: "a" })],
    ["a click", PROSE.ghostDemoKiro, () => fireEvent.pointerDown(document.body)],
    ["a key press", PROSE.ghostDemoKiro, () => fireEvent.keyDown(document.body, { key: "a" })],
  ])("stops at once on %s while a new line is said", { timeout: 120000 }, (_how, line, act1) => {
    app();
    fireEvent.click(watch());
    watchRun(() => bubble() === line);
    advance(300);
    const before = [heading(), atEnd()];
    act1();
    expect(stopButton()).toBeNull();
    expect(bubble()).toBeNull();
    advance(60000);
    expect([heading(), atEnd()]).toEqual(before);
  });
});

describe("Ghost Voltage on the first screen (item C)", () => {
  it("shows a compact Ghost Voltage with the intro line in the title row, just before the Watch button, and speaks nothing", () => {
    app();
    const ghost = document.querySelector(".dcc-intro .dcc-title-ghost");
    expect(ghost).not.toBeNull();
    expect(ghost!.classList.contains("gv-say")).toBe(true);
    expect(screen.getByTestId("live-ghost-intro").textContent).toBe(PROSE.ghostIntro);
    expect(ghost!.compareDocumentPosition(watch()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(ghost!.nextElementSibling).toBe(watch());
    expect(document.querySelector("[role='status']")!.textContent).toBe("");
    advance(5000);
    expect(document.querySelector("[role='status']")!.textContent).toBe("");
  });

  it("is not shown in Work it step by step, where Ghost Voltage stands in the work column", () => {
    app();
    fireEvent.click(screen.getByRole("radio", { name: FIXED.modeStepByStep }));
    expect(screen.queryByTestId("live-ghost-intro")).toBeNull();
    expect(document.querySelector(".dcc-title-ghost")).toBeNull();
    const says = document.querySelectorAll(".gv-say");
    expect(says).toHaveLength(1);
    expect(says[0]!.closest(".dcc-stage")).not.toBeNull();
  });

  it("comes back in the Live calculator", () => {
    app();
    fireEvent.click(screen.getByRole("radio", { name: FIXED.modeStepByStep }));
    fireEvent.click(screen.getByRole("radio", { name: FIXED.modeLive }));
    expect(screen.getByTestId("live-ghost-intro")).toBeInTheDocument();
  });
});
