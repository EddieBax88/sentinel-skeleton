// Master polish, Commit 5 (Dec 2, 2026): the run button and the keyboard. Timers are fake.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App, shippedEntries } from "../App";
import { FIXED, PROSE } from "../copy/strings";
import { ThemeProvider } from "./ThemeProvider";

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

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
const bubble = () => screen.queryByTestId("step-ghost-run-line")?.textContent ?? null;

function advance(ms: number) {
  for (let left = ms; left > 0; left -= 100) act(() => void vi.advanceTimersByTime(Math.min(100, left)));
}

describe("the run button and the keyboard (item D)", () => {
  // A browser fires keydown, then (for Enter on a button) a click, or (for Space) keyup, then a click.
  // user-event waits on real timers, so these tests send the same events with fireEvent.
  const press = (button: HTMLElement, key: string) => {
    fireEvent.keyDown(button, { key });
    if (key === "Enter") fireEvent.click(button);
    fireEvent.keyUp(button, { key });
    if (key === " ") fireEvent.click(button);
  };
  function startRun() {
    app();
    fireEvent.click(watch());
  }

  it("is stopped by Escape while the focus rests on the run button", { timeout: 120000 }, () => {
    startRun();
    advance(500);
    expect(bubble()).toBe(PROSE.ghostDemoStart);
    const button = stopButton()!;
    button.focus();
    expect(document.activeElement).toBe(button);
    press(button, "Escape");
    expect(stopButton()).toBeNull();
    expect(bubble()).toBeNull();
    expect(watch()).toBeInTheDocument();
    advance(30000);
    expect(bubble()).toBeNull();
  });

  it("is stopped by another key such as a letter or Tab on the run button", { timeout: 120000 }, () => {
    startRun();
    advance(500);
    stopButton()!.focus();
    press(stopButton()!, "a");
    expect(stopButton()).toBeNull();
    expect(bubble()).toBeNull();
  });

  it("is stopped once by Enter on the run button, and Enter does not start it again", { timeout: 120000 }, () => {
    startRun();
    advance(500);
    stopButton()!.focus();
    press(stopButton()!, "Enter");
    expect(stopButton()).toBeNull();
    expect(bubble()).toBeNull();
    expect(watch()).toBeInTheDocument();
    advance(30000);
    expect(stopButton()).toBeNull();
    expect(bubble()).toBeNull();
  });

  it("is stopped once by Space on the run button", { timeout: 120000 }, () => {
    startRun();
    advance(500);
    stopButton()!.focus();
    press(stopButton()!, " ");
    expect(stopButton()).toBeNull();
    expect(watch()).toBeInTheDocument();
    advance(30000);
    expect(stopButton()).toBeNull();
  });

  it("still ignores the pointer press on the run button, so the button's own click ends the run", { timeout: 120000 }, async () => {
    app();
    fireEvent.click(watch());
    advance(500);
    const button = stopButton()!;
    fireEvent.pointerDown(button);
    expect(stopButton()).not.toBeNull();
    fireEvent.click(button);
    expect(stopButton()).toBeNull();
  });
});

describe("Ghost Voltage on the first screen (Commit 5, item A4)", () => {
  it("is in the title row of the Live calculator and speaks nothing on load", () => {
    app();
    expect(document.querySelector(".dcc-intro .dcc-title-ghost")).not.toBeNull();
    advance(10000);
    expect(document.querySelector("[role='status']")!.textContent).toBe("");
  });

  it("is not in the title row in Work it step by step", () => {
    app();
    fireEvent.click(screen.getByRole("radio", { name: FIXED.modeStepByStep }));
    expect(document.querySelector(".dcc-intro .dcc-title-ghost")).toBeNull();
  });
});
