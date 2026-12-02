// Master polish, Commit 4 (Dec 2, 2026): the two new lines in the run, and Ghost Voltage on the first screen.
// Timers are fake, so the whole run takes no real time.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App, shippedEntries } from "../App";
import { FIXED, PROSE } from "../copy/strings";
import { RUN_LONG_QUIET_MS } from "../logic/ghostRun";
import { ThemeProvider } from "./ThemeProvider";

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

const LINES = [
  "Hello, judges. I'm Ghost Voltage, an electrician with no hands. Watch me work a box fill.",
  "Same skeleton as Midnight Code Hunt, and a ghost knows skeletons. This app does the code math. A third pack, Creaky Ladder Check, went in with zero core edits.",
  "Now the math. Typing is hard with no fingers.",
  "Kiro built this from specs, steering, and hooks. I walk through walls, and I still cannot get past the commit gate.",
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
    expect(PROSE.ghostDemoSkeleton).toBe(LINES[1]);
    expect(PROSE.ghostDemoMath).toBe(LINES[2]);
    expect(PROSE.ghostDemoKiro).toBe(LINES[3]);
    expect(PROSE.ghostEnd).toBe(LINES[4]);
  });

  it("shows the lines in order, each new line for at least 5,000 ms with Audio quiet, and none cut by the next", () => {
    app();
    fireEvent.click(watch());
    const { first, last, headings } = watchRun(atEnd);
    const order = [...first.entries()].sort((a, b) => a[1] - b[1]).map(([line]) => line);
    expect(order).toEqual(LINES.slice(0, 4));
    for (const line of [PROSE.ghostDemoSkeleton, PROSE.ghostDemoKiro]) {
      // The line stays from its first look until the next line replaces it: at least 5,000 ms.
      const next = order[order.indexOf(line) + 1];
      const gone = next === undefined ? last.get(line)! + 100 : first.get(next)!;
      expect(gone - first.get(line)!).toBeGreaterThanOrEqual(RUN_LONG_QUIET_MS);
    }
    // No line starts before the one before it has left the bubble.
    for (let i = 1; i < 4; i += 1) expect(first.get(order[i]!)!).toBeGreaterThan(last.get(order[i - 1]!)!);
    expect(RUN_LONG_QUIET_MS).toBe(5000);
    // B3: Do the math has not opened while the skeleton line is shown. B4: the Kiro line is shown on Pick the size.
    expect([...headings.get(PROSE.ghostDemoSkeleton)!]).not.toContain("Do the math");
    expect([...headings.get(PROSE.ghostDemoSkeleton)!]).not.toContain("Pick the size");
    expect([...headings.get(PROSE.ghostDemoKiro)!]).toEqual(["Pick the size"]);
    // The math line comes as Do the math opens, and the size pick waits for the Kiro line.
    expect([...headings.get(PROSE.ghostDemoMath)!]).toContain("Do the math");
    expect(atEnd()).toBe(true);
  });

  // The voiced order of the four spoken lines, with no cut, is pinned in judgeDemo.test.tsx.
  it("holds the size pick until the Kiro line has left the bubble", () => {
    app();
    fireEvent.click(watch());
    watchRun(() => bubble() === PROSE.ghostDemoKiro);
    expect(heading()).toBe("Pick the size");
    advance(RUN_LONG_QUIET_MS - 1000);
    expect(bubble()).toBe(PROSE.ghostDemoKiro);
    expect(atEnd()).toBe(false);
    watchRun(atEnd);
  });

  it.each([
    ["a click", PROSE.ghostDemoSkeleton, () => fireEvent.pointerDown(document.body)],
    ["a key press", PROSE.ghostDemoSkeleton, () => fireEvent.keyDown(document.body, { key: "a" })],
    ["a click", PROSE.ghostDemoKiro, () => fireEvent.pointerDown(document.body)],
    ["a key press", PROSE.ghostDemoKiro, () => fireEvent.keyDown(document.body, { key: "a" })],
  ])("stops at once on %s while a new line is said", (_how, line, act1) => {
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
