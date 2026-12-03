// Ghost Voltage's judge demo, the step-mode audit fixes, and the new top bar (Dec 2026).
// Shipped Calculators are used as data. Timers are fake, so the whole run takes no real time.
import { AudioProvider, type SpeechLike } from "@sentinel/ghost-voltage";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App, shippedEntries } from "../App";
import { FIXED, PROSE } from "../copy/strings";
import { RUN_GAP_MS, RUN_AIM_MS, RUN_TYPE_MS } from "../logic/ghostRun";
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
  stubMotion(false);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function stubMotion(reduce: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduce && /prefers-reduced-motion:\s*reduce/.test(query),
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  }));
}

const shell = (children: ReactNode) => <ThemeProvider>{children}</ThemeProvider>;
const watch = () => screen.getByRole("button", { name: FIXED.watchGhostButton });
const stop = () => screen.queryByRole("button", { name: FIXED.letMeTryButton });
const stageHeading = () => document.querySelector("h2[data-stage-index]")?.textContent ?? null;
/** Moves the fake clock 100 ms at a time, so React finishes each update before the next timer fires. */
function advance(ms: number) {
  for (let left = ms; left > 0; left -= 100) act(() => void vi.advanceTimersByTime(Math.min(100, left)));
}

/** Advances 100 ms at a time until done() holds; returns the milliseconds used. */
function runUntil(done: () => boolean, maxMs = 120000): number {
  let used = 0;
  while (!done() && used < maxMs) {
    advance(100);
    used += 100;
  }
  expect(done()).toBe(true);
  return used;
}

describe("the demo button", () => {
  it("sits in the title row of the header, after the lead, and the page has one h1", () => {
    render(shell(<App entries={shippedEntries()} buildMode="test" />));
    const header = screen.getByRole("banner");
    expect(header.contains(watch())).toBe(true);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(watch().getAttribute("data-run")).toBe("off");
  });
});

describe("the judge demo with no voice", () => {
  it("switches to step mode on Box fill, picks the right answers, types the number, and finishes in about 45 seconds or less", { timeout: 120000 }, () => {
    render(shell(<App entries={shippedEntries()} buildMode="test" />));
    fireEvent.click(screen.getByRole("radio", { name: "Conduit fill" }));
    fireEvent.click(watch());
    // The run starts on the first Calculator (Box fill) in step mode, with the first step Preset.
    expect(screen.getByRole("radio", { name: FIXED.modeStepByStep })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Box fill" })).toHaveAttribute("aria-checked", "true");
    expect(stageHeading()).toBe("Find the rule");
    expect(stop()).not.toBeNull();

    const seen = new Set<string>();
    const typedValues: string[] = [];
    const used = runUntil(() => {
      const heading = stageHeading();
      if (heading !== null) seen.add(heading);
      const box = document.querySelector<HTMLInputElement>("input[readonly]");
      if (box !== null && box.value !== "") typedValues.push(box.value);
      return screen.queryByRole("heading", { level: 2, name: "Your path" }) !== null;
    });
    expect([...seen]).toEqual(["Find the rule", "Look up the value", "Do the math", "Pick the size"]);
    // The number is typed one character at a time: each value is a prefix of the next.
    expect(typedValues.length).toBeGreaterThan(1);
    const longest = typedValues[typedValues.length - 1]!;
    for (const value of typedValues) expect(longest.startsWith(value)).toBe(true);
    expect(used).toBeLessThan(45000);
    // The run ends by itself: the button is back, and the screen stays on the end of the path.
    expect(stop()).toBeNull();
    expect(screen.getByRole("button", { name: FIXED.watchGhostButton })).toBeInTheDocument();
    advance(5000);
    expect(screen.getByRole("heading", { level: 2, name: "Your path" })).toBeInTheDocument();
  });

  it("stops where it is on any click, and nothing moves afterward", { timeout: 120000 }, () => {
    render(shell(<App entries={shippedEntries()} buildMode="test" />));
    fireEvent.click(watch());
    advance(RUN_GAP_MS + RUN_AIM_MS + 200);
    const accepted = () => document.querySelectorAll("[data-testid='stage-progress'][data-status='accepted']").length;
    const before = [stageHeading(), accepted()];
    fireEvent.pointerDown(document.body);
    expect(stop()).toBeNull();
    advance(60000);
    expect([stageHeading(), accepted()]).toEqual(before);
  });

  it("stops on a key press, and its own button stops it too", { timeout: 120000 }, () => {
    render(shell(<App entries={shippedEntries()} buildMode="test" />));
    fireEvent.click(watch());
    advance(500);
    fireEvent.keyDown(document.body, { key: "a" });
    expect(stop()).toBeNull();
    fireEvent.click(watch());
    advance(500);
    fireEvent.click(stop()!);
    expect(stop()).toBeNull();
    advance(60000);
    expect(screen.queryByRole("heading", { level: 2, name: "Your path" })).toBeNull();
  });

  it("stops when the viewer goes back to the Live calculator", { timeout: 120000 }, () => {
    render(shell(<App entries={shippedEntries()} buildMode="test" />));
    fireEvent.click(watch());
    advance(500);
    fireEvent.click(screen.getByRole("radio", { name: FIXED.modeLive }));
    expect(screen.getByRole("button", { name: FIXED.watchGhostButton })).toBeInTheDocument();
    advance(60000);
    expect(screen.getByRole("radio", { name: FIXED.modeLive })).toHaveAttribute("aria-checked", "true");
  });

  it("starts a fresh run each time", { timeout: 120000 }, () => {
    render(shell(<App entries={shippedEntries()} buildMode="test" />));
    fireEvent.click(watch());
    runUntil(() => screen.queryByRole("heading", { level: 2, name: "Your path" }) !== null);
    fireEvent.click(watch());
    expect(stageHeading()).toBe("Find the rule");
    runUntil(() => screen.queryByRole("heading", { level: 2, name: "Your path" }) !== null);
  });

  it("types the whole number at once under reduced motion", { timeout: 120000 }, () => {
    stubMotion(true);
    render(shell(<App entries={shippedEntries()} buildMode="test" />));
    fireEvent.click(watch());
    runUntil(() => (document.querySelector<HTMLInputElement>("input[readonly]")?.value ?? "") !== "");
    const box = document.querySelector<HTMLInputElement>("input[readonly]")!;
    // The whole number is there from the first look, not one character at a time.
    expect(box.value.length).toBeGreaterThan(1);
    expect(RUN_TYPE_MS).toBeGreaterThan(0);
  });
});

describe("the judge demo with a voice", () => {
  function controlledVoice() {
    const log: string[] = [];
    let speaking = false;
    const speech: SpeechLike = {
      speak: (u) => {
        log.push(`speak:${(u as unknown as FakeUtterance).text}`);
        speaking = true;
      },
      cancel: () => {
        log.push(speaking ? "CUT" : "cancel");
        speaking = false;
      },
      getVoices: () => [],
      get speaking() {
        return speaking;
      },
      get pending() {
        return false;
      },
    };
    return { speech, log, finish: () => void (speaking = false), spoken: () => log.filter((l) => l.startsWith("speak:")) };
  }

  it("says its eight lines in order, each only when the line before it is done, and holds the size pick for the pick line", { timeout: 120000 }, async () => {
    const { StepByStep } = await import("./StepByStep");
    const { createCalcRegistry } = await import("../logic/registry");
    const { firstStepPreset } = await import("../../test/support/stepWalk");
    const entries = shippedEntries();
    const registry = createCalcRegistry(entries);
    const ds = entries[0]!.dataSet;
    const preset = firstStepPreset(ds);
    const voice = controlledVoice();
    const ended = vi.fn();
    render(
      <ThemeProvider>
        <AudioProvider speech={voice.speech} engine={{ unlock() {}, play() {} }}>
          <StepByStep
            registry={registry}
            calcId={ds.calcId}
            presetId={preset.id}
            presetFields={preset.fields}
            onBackToLive={() => {}}
            demo={{ runId: 1, onEnd: ended }}
          />
        </AudioProvider>
      </ThemeProvider>,
    );
    const said = (...lines: string[]) => expect(voice.spoken()).toEqual(lines.map((l) => "speak:" + l));
    const noEnd = () => expect(screen.queryByRole("heading", { level: 2, name: "Your path" })).toBeNull();
    said(PROSE.ghostDemoStart);
    // No pick is made during the start line or the help line.
    const accepted = () => document.querySelectorAll("[data-testid='stage-progress'][data-status='accepted']").length;
    advance(RUN_GAP_MS + RUN_AIM_MS + 500);
    expect(accepted()).toBe(0);
    // A voice that never ends cannot stall the run: after twice the word wait the next line comes, with no cut.
    runUntil(() => voice.spoken().length === 2);
    said(PROSE.ghostDemoStart, PROSE.ghostDemoHelp);
    advance(RUN_GAP_MS + RUN_AIM_MS + 500);
    expect(accepted()).toBe(0);
    voice.finish();
    runUntil(() => voice.spoken().length === 3);
    expect(voice.spoken().at(-1)).toBe("speak:" + PROSE.ghostDemoFind);
    // The picks of Find the rule are made while the find line is said and after it.
    runUntil(() => accepted() > 0);
    voice.finish();
    // The look line comes when Look up the value has opened and the find line is finished.
    runUntil(() => voice.spoken().length === 4);
    expect(voice.spoken().at(-1)).toBe("speak:" + PROSE.ghostDemoLook);
    expect(stageHeading()).toBe("Look up the value");
    // The look line is busy: Do the math does not open, and the math line waits.
    advance(8000);
    voice.finish();
    runUntil(() => stageHeading() === "Do the math");
    runUntil(() => voice.spoken().length === 5);
    expect(voice.spoken().at(-1)).toBe("speak:" + PROSE.ghostDemoMath);
    // The number is typed when the math line is finished: Pick the size does not open before that.
    advance(4000);
    expect(stageHeading()).toBe("Do the math");
    voice.finish();
    // The Kiro line starts when the math line is finished, before Pick the size has opened.
    runUntil(() => voice.spoken().length === 6);
    expect(voice.spoken().at(-1)).toBe("speak:" + PROSE.ghostDemoKiro);
    runUntil(() => stageHeading() === "Pick the size");
    // The pick line waits until the Kiro line is finished.
    advance(1500);
    expect(voice.spoken()).toHaveLength(6);
    voice.finish();
    runUntil(() => voice.spoken().length === 7);
    expect(voice.spoken().at(-1)).toBe("speak:" + PROSE.ghostDemoPick);
    // The size pick waits while the pick line is busy: the end of the path is not reached.
    noEnd();
    advance(3000);
    noEnd();
    // It goes soon after the voice is done (the floor for the words, then the pick), and cuts nothing.
    voice.finish();
    const mark = voice.log.length;
    const after = runUntil(() => screen.queryByRole("heading", { level: 2, name: "Your path" }) !== null);
    expect(after).toBeLessThan(8000);
    expect(ended).toHaveBeenCalled();
    expect(voice.log.slice(mark)).not.toContain("CUT");
    // Per-pick speech is off while the demo runs.
    expect(voice.spoken().filter((l) => /correct|that is not it/i.test(l))).toEqual([]);
    said(
      PROSE.ghostDemoStart,
      PROSE.ghostDemoHelp,
      PROSE.ghostDemoFind,
      PROSE.ghostDemoLook,
      PROSE.ghostDemoMath,
      PROSE.ghostDemoKiro,
      PROSE.ghostDemoPick,
    );
  });
});

describe("step mode opens on a Preset (audit fix 1)", () => {
  it.each(["Box fill", "Conduit fill", "Motor branch circuit"])("%s: never shows the empty Preset prompt", (name) => {
    render(shell(<App entries={shippedEntries()} buildMode="test" />));
    fireEvent.click(screen.getByRole("radio", { name }));
    fireEvent.click(screen.getByRole("radio", { name: FIXED.modeStepByStep }));
    expect(screen.queryByText("Choose a preset to start.")).toBeNull();
    expect(screen.queryByTestId("step-choose-preset")).toBeNull();
    expect(screen.getByTestId("step-by-step")).toBeInTheDocument();
    const group = screen.getByRole("radiogroup", { name: "Preset" });
    expect(within(group).getAllByRole("radio").filter((r) => r.getAttribute("aria-checked") === "true")).toHaveLength(1);
  });

  it("keeps a first Preset after switching Calculators in step mode", () => {
    render(shell(<App entries={shippedEntries()} buildMode="test" />));
    fireEvent.click(screen.getByRole("radio", { name: FIXED.modeStepByStep }));
    for (const name of ["Conduit fill", "Motor branch circuit", "Box fill"]) {
      fireEvent.click(screen.getByRole("radio", { name }));
      expect(screen.getByTestId("step-by-step")).toBeInTheDocument();
    }
  });
});

describe("the Live screen (Dec 2026)", () => {
  it("labels the presets Examples, offers Reset, and puts the book trail below the result", () => {
    render(shell(<App entries={shippedEntries()} buildMode="test" />));
    expect(screen.getByText(FIXED.examplesLabel)).toBeInTheDocument();
    const card = screen.getByTestId("result-card");
    const trail = document.querySelector("[data-trail-panel]")!;
    expect(card.compareDocumentPosition(trail) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(card.querySelector("[data-testid='readout']")).not.toBeNull();
    expect(document.querySelector(".bm-strip")).toBeNull();
  });

  it("Reset puts the first Preset back after the Overfilled box example", () => {
    render(shell(<App entries={shippedEntries()} buildMode="test" />));
    const readout = () => screen.getByTestId("readout").textContent;
    const first = readout();
    fireEvent.click(screen.getByRole("button", { name: FIXED.presetOverfilledBox }));
    expect(readout()).toMatch(/over/i);
    expect(readout()).not.toMatch(/within/i);
    fireEvent.click(screen.getByRole("button", { name: FIXED.resetButton }));
    expect(readout()).toBe(first);
    expect(screen.getByRole("button", { name: FIXED.presetFourInchSquareBox })).toHaveAttribute("aria-pressed", "true");
  });

  it("gives every wire-count input a numeric keypad", () => {
    render(shell(<App entries={shippedEntries()} buildMode="test" />));
    for (const name of ["Box fill", "Conduit fill"]) {
      fireEvent.click(screen.getByRole("radio", { name }));
      const counts = [...document.querySelectorAll<HTMLInputElement>("input[type=number]")];
      expect(counts.length, name).toBeGreaterThan(0);
      for (const input of counts) expect(input.getAttribute("inputmode"), input.id).toBe("numeric");
    }
  });
});

describe("the top bar and the step link (Dec 2026)", () => {
  it("is one slim row: brand, Audio, theme button, pill, with the title and lead below it", () => {
    render(shell(<App entries={shippedEntries()} buildMode="test" />));
    const header = screen.getByRole("banner");
    const bar = header.querySelector(".dcc-bar")!;
    expect(within(bar as HTMLElement).getByRole("switch", { name: FIXED.audioLabel })).toBeInTheDocument();
    expect(bar.querySelector("button[data-theme-cycler]")).not.toBeNull();
    expect(within(bar as HTMLElement).getByRole("link", { name: FIXED.switcherLinkText })).toHaveAttribute("title", FIXED.switcherLinkTip);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(bar.contains(h1)).toBe(false);
    expect(bar.compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByRole("radiogroup", { name: "Theme" })).toBeNull();
  });

  it("tells the two modes apart with short subtitles and tooltips", () => {
    render(shell(<App entries={shippedEntries()} buildMode="test" />));
    expect(screen.getByRole("radio", { name: FIXED.modeLive })).toHaveAttribute("title", "Instant code check");
    expect(screen.getByRole("radio", { name: FIXED.modeStepByStep })).toHaveAttribute("title", "Guided math practice");
    expect(screen.getByText("Instant code check")).toBeInTheDocument();
    expect(screen.getByText("Guided math practice")).toBeInTheDocument();
  });

  it("opens ?mode=step with no focus on a stage heading", () => {
    window.history.pushState({}, "", "/?mode=step");
    render(shell(<App entries={shippedEntries()} buildMode="test" />));
    expect(screen.getByTestId("step-by-step")).toBeInTheDocument();
    expect(document.activeElement).toBe(document.body);
    window.history.pushState({}, "", "/");
  });
});
