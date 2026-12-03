// Master polish, Commit 6 (Dec 2, 2026), item B: the run ends on the Answer and the meter. Timers are fake.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App, shippedEntries } from "../App";
import { FIXED } from "../copy/strings";
import { RUN_HOLD_MS } from "../logic/ghostRun";
import { createCalcRegistry } from "../logic/registry";
import { walkToEnd } from "../../test/support/stepWalk";
import { StepEndScreen } from "./StepEndScreen";
import { ThemeProvider } from "./ThemeProvider";

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

const WINDOW_H = 600;

function stubMedia(reduced: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && /prefers-reduced-motion:\s*reduce/.test(query),
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  }));
}

/** Puts Ghost Voltage's bubble at 300, the Answer at 700, and the picture at 500, each 40 tall, in a 600 tall window. */
function stubLayout() {
  Object.defineProperty(HTMLElement.prototype, "offsetTop", {
    configurable: true,
    get(this: HTMLElement) {
      if (this.classList.contains("dcc-say")) return 300;
      if (this.querySelector('[data-testid="step-end-answer"]') !== null && this.children.length === 2) return 700;
      if (this.getAttribute("data-testid") === "step-diagram") return 500;
      return 0;
    },
  });
  Object.defineProperty(HTMLElement.prototype, "offsetHeight", { configurable: true, get: () => 40 });
  vi.stubGlobal("innerHeight", WINDOW_H);
}

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
  stubMedia(false);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete (HTMLElement.prototype as unknown as Record<string, unknown>).offsetTop;
  delete (HTMLElement.prototype as unknown as Record<string, unknown>).offsetHeight;
});

const app = () => render(<ThemeProvider><App entries={shippedEntries()} buildMode="test" /></ThemeProvider>);
const watch = () => screen.getByRole("button", { name: FIXED.watchGhostButton });
const yourTurn = () => screen.queryByRole("button", { name: FIXED.yourTurnButton });
const endBubble = () => screen.queryByTestId("step-end-ghost");

function advance(ms: number) {
  for (let left = ms; left > 0; left -= 100) act(() => void vi.advanceTimersByTime(Math.min(100, left)));
}
function runUntil(done: () => boolean, maxMs = 120000) {
  let used = 0;
  while (!done() && used < maxMs) {
    advance(100);
    used += 100;
  }
  expect(done()).toBe(true);
}

/** Starts the run and goes on until Ghost Voltage's end bubble shows, with the scroll spy ready. */
function runToLitEnd() {
  const scrollBy = vi.fn();
  vi.stubGlobal("scrollBy", scrollBy);
  app();
  fireEvent.click(watch());
  runUntil(() => endBubble() !== null);
  return scrollBy;
}

describe("the one scroll after the end line of a run", () => {
  it("happens once, smoothly, when the end line has been held, and puts the bubble, Answer and picture in the window", () => {
    stubLayout();
    const scrollBy = runToLitEnd();
    const before = scrollBy.mock.calls.length;
    advance(RUN_HOLD_MS - 300);
    expect(scrollBy.mock.calls.length).toBe(before);
    advance(600);
    expect(scrollBy.mock.calls.length).toBe(before + 1);
    // The span runs from the bubble (300) to the bottom of the Answer (700 + 40), and keeps a 16 px margin.
    expect(scrollBy.mock.calls.at(-1)![0]).toEqual({ top: 700 + 40 + 16 - WINDOW_H, behavior: "smooth" });
    advance(30000);
    expect(scrollBy.mock.calls.length).toBe(before + 1);
  });

  it("jumps with no animation under reduced motion", () => {
    stubMedia(true);
    stubLayout();
    const scrollBy = runToLitEnd();
    const before = scrollBy.mock.calls.length;
    advance(RUN_HOLD_MS + 300);
    expect(scrollBy.mock.calls.length).toBe(before + 1);
    expect(scrollBy.mock.calls.at(-1)![0]).toEqual({ top: 700 + 40 + 16 - WINDOW_H, behavior: "auto" });
  });

  it.each([
    ["a click", () => fireEvent.pointerDown(document.body)],
    ["a key press", () => fireEvent.keyDown(document.body, { key: "a" })],
  ])("does not happen when %s stops the run during the end line", (_name, press) => {
    stubLayout();
    const scrollBy = runToLitEnd();
    const before = scrollBy.mock.calls.length;
    advance(800);
    press();
    advance(30000);
    expect(scrollBy.mock.calls.length).toBe(before);
  });

  it("does not happen when a person finishes by hand", { timeout: 120000 }, () => {
    stubLayout();
    const scrollBy = vi.fn();
    vi.stubGlobal("scrollBy", scrollBy);
    const entries = shippedEntries();
    walkToEnd(createCalcRegistry(entries), entries[0]!.dataSet.calcId);
    advance(30000);
    expect(screen.getByTestId("step-end-answer")).toBeInTheDocument();
    expect(scrollBy).not.toHaveBeenCalled();
  });
});

describe("Your turn", () => {
  it("starts fresh and puts the page back at the top", () => {
    stubLayout();
    runToLitEnd();
    advance(RUN_HOLD_MS + 300);
    vi.stubGlobal("scrollY", 172);
    const scrollTo = vi.fn();
    vi.stubGlobal("scrollTo", scrollTo);
    fireEvent.click(yourTurn()!);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: "auto" });
    expect(screen.queryByRole("heading", { level: 2, name: "Your path" })).toBeNull();
    expect(yourTurn()).toBeNull();
  });
});

describe("the end screen's order", () => {
  it("puts the picture before the Sentinel link and the Back button, in reading order", () => {
    render(
      <StepEndScreen
        accepted={{}}
        answer="The answer."
        citation="Citation"
        hint="Hint"
        onBackToLive={() => {}}
        aside={<div data-testid="step-diagram">picture</div>}
      />,
    );
    const picture = screen.getByTestId("step-diagram");
    const link = screen.getByTestId("sentinel-link");
    const back = screen.getByRole("button", { name: "Back to the Live calculator" });
    const follows = Node.DOCUMENT_POSITION_FOLLOWING;
    expect(picture.compareDocumentPosition(link) & follows).toBeTruthy();
    expect(picture.compareDocumentPosition(back) & follows).toBeTruthy();
    // The Answer is still above the picture, so the run can end on both.
    expect(screen.getByTestId("step-end-answer").compareDocumentPosition(picture) & follows).toBeTruthy();
  });
});
