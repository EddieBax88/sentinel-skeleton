// DU-A1 to DU-A3: the header, Ghost Voltage in the stages, and the lit end of "Work it step by step".
// Founder change of Nov 30, 2026 (items 3, 5 and 7). Speech and sound objects here are fictional.
import { AudioProvider, useAudio, type SpeechLike } from "@sentinel/ghost-voltage";
import type { SoundEngine } from "@sentinel/ghost-voltage";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { firstStepPreset, walkToEnd } from "../../test/support/stepWalk";
import { makeFakeTicker, setReducedMotion, type FakeTicker } from "../../test/support/fakeTicker";
import { App, shippedEntries } from "../App";
import { FIXED, PROSE } from "../copy/strings";
import { WRONG_PICK_LINES } from "../logic/wrongPickLine";
import { createCalcRegistry } from "../logic/registry";
import { defaultMethod, trailFor, trailRows } from "../logic/trailSets";
import { TickContext } from "./providers";
import { Shell } from "./Shell";
import { StepByStep } from "./StepByStep";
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
  vi.stubGlobal("SpeechSynthesisUtterance", FakeUtterance);
  setReducedMotion(false);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function fakeEngine(log: string[]): SoundEngine {
  return {
    unlock: () => {
      log.push("unlock");
    },
    play: (cue) => {
      log.push(cue);
    },
  };
}

function fakeSpeech(log: string[]): SpeechLike {
  return {
    speak: (u) => {
      log.push(`speak:${(u as unknown as FakeUtterance).text}`);
    },
    cancel: () => {
      log.push("cancel");
    },
    getVoices: () => [],
  };
}

/** Turns Audio Off once, at mount. */
function TurnOff() {
  const { setOn } = useAudio();
  useEffect(() => {
    setOn(false);
    // Once, at mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

/** A page with a fake ticker, fake sound and fake speech. */
function makeWorld(off = false) {
  const soundLog: string[] = [];
  const speechLog: string[] = [];
  const ticker = makeFakeTicker();
  const engine = fakeEngine(soundLog);
  const speech = fakeSpeech(speechLog);
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <TickContext.Provider value={ticker}>
      <AudioProvider engine={engine} speech={speech}>
        {off ? <TurnOff /> : null}
        <Shell title={FIXED.appTitle}>{children}</Shell>
      </AudioProvider>
    </TickContext.Provider>
  );
  return {
    ticker,
    Wrapper,
    cues: () => soundLog.filter((c) => c !== "unlock"),
    spoken: () => speechLog.filter((l) => l.startsWith("speak:")),
  };
}

/** Fires the ticker until no interval runs. */
function finish(ticker: FakeTicker): void {
  for (let i = 0; i < 100 && ticker.active() > 0; i++) act(() => ticker.fire());
  expect(ticker.active()).toBe(0);
}

const page = () => document.querySelector<HTMLElement>(".dcc-app")!;
const rungEl = () => document.querySelector<HTMLElement>(".tr-rung")!;

describe("DU-A1: the header", () => {
  it("holds the Audio switch first, then the theme, then the pill, and the stencil title", async () => {
    const { container } = render(
      <ThemeProvider>
        <App entries={shippedEntries()} buildMode="test" />
      </ThemeProvider>,
    );
    const switches = screen.getAllByRole("switch");
    expect(switches).toHaveLength(1);
    const audio = screen.getByRole("switch", { name: FIXED.audioLabel }) as HTMLInputElement;
    expect(audio.checked).toBe(true);
    expect(screen.queryByRole("switch", { name: "Sound" })).toBeNull();
    expect(screen.queryByRole("switch", { name: "Voice" })).toBeNull();

    await userEvent.tab();
    expect(document.activeElement).toBe(audio);

    const pill = container.querySelector("header .gv-apps")!;
    expect(pill).not.toBeNull();
    expect(within(pill as HTMLElement).getByRole("link", { name: FIXED.switcherLinkText })).toBeTruthy();
    expect(within(pill as HTMLElement).getByText(FIXED.appTitle).getAttribute("aria-current")).toBe("page");

    // The theme control is one button since Dec 2026.
    const theme = container.querySelector("button[data-theme-cycler]")!;
    const follows = Node.DOCUMENT_POSITION_FOLLOWING;
    expect(audio.compareDocumentPosition(theme) & follows).toBeTruthy();
    expect(theme.compareDocumentPosition(pill) & follows).toBeTruthy();

    expect(screen.getByRole("heading", { level: 1 }).classList.contains("dcc-title")).toBe(true);
  });
});

describe("DU-A2: Ghost Voltage in the stages", () => {
  function openFirstStage(world: ReturnType<typeof makeWorld>) {
    const entries = shippedEntries();
    const registry = createCalcRegistry(entries);
    const ds = entries[0]!.dataSet;
    const preset = firstStepPreset(ds);
    render(
      <StepByStep
        registry={registry}
        calcId={ds.calcId}
        presetId={preset.id}
        presetFields={preset.fields}
        onBackToLive={() => {}}
      />,
      { wrapper: world.Wrapper },
    );
    const answer = trailRows(trailFor(ds.trails, defaultMethod(ds.trails)))[0]!.answer;
    const wrongPick = () => {
      const group = screen.getByRole("group");
      const button = within(group)
        .getAllByRole("button")
        .find((b) => b.textContent !== answer)!;
      fireEvent.click(button);
    };
    const rightPick = () => fireEvent.click(screen.getByRole("button", { name: answer }));
    return { wrongPick, rightPick };
  }

  const mood = () => document.querySelector(".gv-say")!.getAttribute("data-mood");

  it("is idle at the start, with its opening line and its name", () => {
    openFirstStage(makeWorld());
    expect(mood()).toBe("idle");
    expect(screen.getByTestId("step-ghost-intro").textContent).toBe(PROSE.ghostIntro);
    const name = document.querySelector(".gv-name")!;
    expect(name.textContent).toBe(FIXED.ghostName);
    expect(name.getAttribute("aria-hidden")).toBe("true");
  });

  it("is sassy after a wrong pick, with the wrong-pick line in its bubble and one spoken line", () => {
    const world = makeWorld();
    const { wrongPick } = openFirstStage(world);
    wrongPick();
    expect(mood()).toBe("sass");
    const verdict = screen.getByTestId("stage-verdict");
    expect(verdict.closest(".gv-say")).toBe(document.querySelector(".gv-say"));
    expect(WRONG_PICK_LINES).toContain(screen.getByTestId("wrong-pick-extra").textContent);
    const spoken = world.spoken();
    expect(spoken).toHaveLength(1);
    for (const line of WRONG_PICK_LINES) expect(spoken[0]).not.toContain(line);
  });

  it("is happy after a right pick and says Correct.", () => {
    const world = makeWorld();
    const { rightPick } = openFirstStage(world);
    rightPick();
    expect(mood()).toBe("happy");
    expect(world.spoken()).toEqual(["speak:Correct."]);
  });

  it("says nothing with Audio Off, after a wrong pick and after a right pick", () => {
    const world = makeWorld(true);
    const { wrongPick, rightPick } = openFirstStage(world);
    wrongPick();
    rightPick();
    expect(world.spoken()).toEqual([]);
  });
});

describe("DU-A3: the end of Work it step by step", () => {
  const shipped = shippedEntries().map((e) => [e.dataSet.calcLabel, e.dataSet.calcId] as const);

  function walk(world: ReturnType<typeof makeWorld>, calcId: string) {
    const registry = createCalcRegistry(shippedEntries());
    return walkToEnd(registry, calcId, () => {}, world.Wrapper);
  }

  it.each(shipped)("%s: the sweep lights the rung, the page, and Ghost Voltage, with the cues", (_label, calcId) => {
    const world = makeWorld();
    walk(world, calcId);
    expect(screen.queryByTestId("step-end-ghost")).toBeNull();
    expect(page().getAttribute("data-lights")).toBe("off");

    finish(world.ticker);
    expect(rungEl().getAttribute("data-lit")).toBe("true");
    const steps = [...document.querySelectorAll("li.tr-step")];
    expect(steps.length).toBeGreaterThan(0);
    for (const li of steps) expect(li.getAttribute("data-state")).toBe("closed");
    expect(page().getAttribute("data-lights")).toBe("on");

    const ghost = screen.getByTestId("step-end-ghost");
    expect(ghost.textContent).toBe(PROSE.ghostEnd);
    expect(ghost.closest(".gv-say")!.getAttribute("data-mood")).toBe("proud");

    const cues = world.cues();
    expect(cues).toContain("relay");
    expect(cues.filter((c) => c === "tone")).toHaveLength(1);
    expect(cues[cues.length - 1]).toBe("tone");
    expect(cues).not.toContain("drop");
    expect(world.spoken().pop()).toBe(`speak:${PROSE.ghostEnd}`);
  });

  it("Replay turns the lights off and plays the path again", () => {
    const world = makeWorld();
    walk(world, shipped[0]![1]);
    finish(world.ticker);
    fireEvent.click(screen.getByRole("button", { name: FIXED.replayPathButton }));
    expect(page().getAttribute("data-lights")).toBe("off");
    expect(screen.queryByTestId("step-end-ghost")).toBeNull();
    finish(world.ticker);
    expect(page().getAttribute("data-lights")).toBe("on");
    expect(screen.getByTestId("step-end-ghost").textContent).toBe(PROSE.ghostEnd);
    expect(world.cues().filter((c) => c === "tone")).toHaveLength(2);
  });

  it("under reduced motion the rung rests lit at once, with no Replay", () => {
    setReducedMotion(true);
    const world = makeWorld();
    walk(world, shipped[0]![1]);
    expect(world.ticker.started).toHaveLength(0);
    expect(rungEl().getAttribute("data-lit")).toBe("true");
    expect(page().getAttribute("data-lights")).toBe("on");
    expect(screen.getByTestId("step-end-ghost").textContent).toBe(PROSE.ghostEnd);
    expect(screen.queryByRole("button", { name: FIXED.replayPathButton })).toBeNull();
  });

  it("with Audio Off plays no cue and says nothing, and the lights still come on", () => {
    const world = makeWorld(true);
    walk(world, shipped[0]![1]);
    finish(world.ticker);
    expect(world.cues()).toEqual([]);
    expect(world.spoken()).toEqual([]);
    expect(page().getAttribute("data-lights")).toBe("on");
  });

  it("puts the lights out when the end screen goes away", () => {
    const world = makeWorld();
    const { view } = walk(world, shipped[0]![1]);
    finish(world.ticker);
    expect(page().getAttribute("data-lights")).toBe("on");
    view.rerender(<p>Other content</p>);
    expect(page().getAttribute("data-lights")).toBe("off");
  });
});
