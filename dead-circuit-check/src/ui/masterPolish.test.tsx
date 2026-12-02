// Master polish, Commit 2 (Dec 2, 2026): the top bar, run lines in the bubble, "Your turn", page follow.
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App, shippedEntries } from "../App";
import { FIXED, PROSE } from "../copy/strings";
import { RUN_HOLD_MS } from "../logic/ghostRun";
import { followParts } from "./followRun";
import { ThemeProvider } from "./ThemeProvider";

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

beforeEach(() => {
  vi.useFakeTimers();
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
  vi.restoreAllMocks();
});

const app = () => render(<ThemeProvider><App entries={shippedEntries()} buildMode="test" /></ThemeProvider>);
const watch = () => screen.getByRole("button", { name: FIXED.watchGhostButton });
const heading2 = () => document.querySelector("h2[data-stage-index]")?.textContent ?? null;
const atEnd = () => screen.queryByRole("heading", { level: 2, name: "Your path" }) !== null;
const yourTurn = () => screen.queryByRole("button", { name: FIXED.yourTurnButton });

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
const runToEnd = () => {
  fireEvent.click(watch());
  runUntil(atEnd);
  // The run ends by itself a moment later.
  advance(300);
};

describe("the top bar matches Midnight Code Hunt", () => {
  it("reads the app name as the brand, the founder line as the one h1, and the lead under it", () => {
    app();
    expect(document.querySelector(".dcc-brand")!.textContent).toBe(FIXED.appTitle);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.textContent).toBe("Check it against the book.");
    expect(h1.nextElementSibling?.textContent).toBe(PROSE.appLead);
    expect("brandName" in FIXED).toBe(false);
  });

  it("keeps the order brand, Audio, theme button, pill, with Audio set like Midnight Code Hunt's", () => {
    app();
    const bar = document.querySelector(".dcc-bar")!;
    const brand = bar.querySelector(".dcc-brand")!;
    const audio = bar.querySelector(".gv-audio")!;
    const theme = bar.querySelector("button[data-theme-cycler]")!;
    const pill = bar.querySelector(".gv-apps")!;
    const follows = Node.DOCUMENT_POSITION_FOLLOWING;
    expect(brand.compareDocumentPosition(audio) & follows).toBeTruthy();
    expect(audio.compareDocumentPosition(theme) & follows).toBeTruthy();
    expect(theme.compareDocumentPosition(pill) & follows).toBeTruthy();
    for (const word of ["font-label", "uppercase", "tracking-wide"]) expect(audio.className + " " + audio.innerHTML).toContain(word);
  });

  it("leaves the document title as Dead Circuit Check", () => {
    const html = readFileSync(join(__dirname, "..", "..", "index.html"), "utf8");
    expect(html).toContain("<title>Dead Circuit Check</title>");
  });
});

describe("run lines show in Ghost Voltage's bubble", () => {
  it("shows the intro from its start and keeps it for 2,500 ms with Audio quiet, then the help line takes its place", { timeout: 120000 }, () => {
    app();
    fireEvent.click(watch());
    expect(screen.getByTestId("step-ghost-run-line").textContent).toBe(PROSE.ghostDemoStart);
    expect(screen.queryByTestId("step-ghost-intro")).toBeNull();
    advance(RUN_HOLD_MS - 300);
    expect(screen.getByTestId("step-ghost-run-line").textContent).toBe(PROSE.ghostDemoStart);
    // Commit 4: the next run line starts when the intro is finished, so the bubble never returns to the Stage text between them.
    advance(700);
    expect(screen.getByTestId("step-ghost-run-line").textContent).toBe(PROSE.ghostDemoHelp);
  });

  it("shows the other run lines too, in order, and changes no pick time", { timeout: 120000 }, () => {
    app();
    fireEvent.click(watch());
    const seen = new Set<string>();
    runUntil(() => {
      const line = screen.queryByTestId("step-ghost-run-line");
      if (line !== null) seen.add(line.textContent ?? "");
      return atEnd();
    });
    expect([...seen]).toEqual([
      PROSE.ghostDemoStart,
      PROSE.ghostDemoHelp,
      PROSE.ghostDemoFind,
      PROSE.ghostDemoLook,
      PROSE.ghostDemoMath,
      PROSE.ghostDemoKiro,
      PROSE.ghostDemoPick,
    ]);
    expect(RUN_HOLD_MS).toBe(2500);
  });

  it("never shows a run line to a learner working by hand", () => {
    app();
    fireEvent.click(screen.getByRole("radio", { name: FIXED.modeStepByStep }));
    advance(5000);
    expect(screen.queryByTestId("step-ghost-run-line")).toBeNull();
    expect(screen.getByTestId("step-ghost-intro").textContent).toBe(PROSE.ghostIntro);
  });
});

describe('"Your turn" after a run', () => {
  it("is the first button of the end row and the one primary button, and starts the Preset fresh", () => {
    app();
    runToEnd();
    const button = yourTurn()!;
    expect(button).not.toBeNull();
    const row = screen.getByTestId("step-end-ghost-row");
    expect(within(row).getAllByRole("button")[0]).toBe(button);
    expect(button.className).toContain("bg-primary");
    fireEvent.click(button);
    expect(atEnd()).toBe(false);
    expect(heading2()).toBe("Find the rule");
    expect(yourTurn()).toBeNull();
    expect(document.querySelectorAll("[data-testid='stage-progress'][data-status='accepted']")).toHaveLength(0);
    expect(document.querySelector(".dcc-app")!.getAttribute("data-lights")).toBe("off");
    expect(document.activeElement).toBe(document.querySelector("h2[data-stage-index]"));
    expect(screen.getByRole("radiogroup", { name: "Preset" })).toBeInTheDocument();
    expect(screen.getByTestId("step-diagram")).toBeInTheDocument();
    // Nothing runs by itself afterward.
    advance(20000);
    expect(heading2()).toBe("Find the rule");
  });

  it.each([
    ["the Mode button, through the Live calculator", () => {
      fireEvent.click(screen.getByRole("radio", { name: FIXED.modeLive }));
      fireEvent.click(screen.getByRole("radio", { name: FIXED.modeStepByStep }));
    }],
    ["the Mode button, chosen again", () => fireEvent.click(screen.getByRole("radio", { name: FIXED.modeStepByStep }))],
    ["another Calculator", () => fireEvent.click(screen.getByRole("radio", { name: "Conduit fill" }))],
    ["Back to the Live calculator, then step mode", () => {
      fireEvent.click(screen.getByRole("button", { name: "Back to the Live calculator" }));
      fireEvent.click(screen.getByRole("radio", { name: FIXED.modeStepByStep }));
    }],
    ["Watch Ghost run it again", () => fireEvent.click(watch())],
  ])("never shows a finished run when step mode opens by %s", (_name, route) => {
    app();
    runToEnd();
    expect(atEnd()).toBe(true);
    route();
    expect(atEnd()).toBe(false);
    expect(yourTurn()).toBeNull();
    expect(heading2()).toBe("Find the rule");
    expect(document.querySelector(".dcc-app")!.getAttribute("data-lights")).toBe("off");
  });

  it("never shows a finished run after another Preset is picked", () => {
    app();
    runToEnd();
    const presets = within(screen.getByRole("radiogroup", { name: "Preset" })).getAllByRole("radio");
    if (presets.length > 1) {
      fireEvent.click(presets[1]!);
      expect(atEnd()).toBe(false);
      expect(yourTurn()).toBeNull();
    } else {
      expect(presets).toHaveLength(1);
    }
  });

  it("is not on the end screen of a run that was stopped, or of a learner's own finish", { timeout: 120000 }, () => {
    app();
    fireEvent.click(watch());
    advance(500);
    fireEvent.click(screen.getByRole("button", { name: FIXED.letMeTryButton }));
    expect(yourTurn()).toBeNull();
    expect(atEnd()).toBe(false);
  });
});

describe("page follow", () => {
  const offsets = (tops: Record<string, number>, height = 40) => {
    Object.defineProperty(HTMLElement.prototype, "offsetTop", {
      configurable: true,
      get(this: HTMLElement) {
        return Number(this.getAttribute("data-top") ?? 0) + (tops[this.className.split(" ")[0] ?? ""] ?? 0);
      },
    });
    Object.defineProperty(HTMLElement.prototype, "offsetHeight", { configurable: true, get: () => height });
  };
  afterEach(() => {
    delete (HTMLElement.prototype as unknown as Record<string, unknown>).offsetTop;
    delete (HTMLElement.prototype as unknown as Record<string, unknown>).offsetHeight;
  });

  const part = (top: number) => {
    const el = document.createElement("div");
    el.setAttribute("data-top", String(top));
    document.body.append(el);
    return el;
  };

  it("scrolls just enough, smooth, when a part is below the window; at once under reduced motion", () => {
    offsets({});
    vi.stubGlobal("innerHeight", 600);
    const scrollBy = vi.fn();
    vi.stubGlobal("scrollBy", scrollBy);
    const bubble = part(300);
    const control = part(700);
    followParts([bubble, control], false);
    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy.mock.calls[0]![0]).toEqual({ top: 700 + 40 + 16 - 600, behavior: "smooth" });
    followParts([bubble, control], true);
    expect(scrollBy.mock.calls[1]![0].behavior).toBe("auto");
  });

  it("does not scroll when both parts are inside the window", () => {
    offsets({});
    vi.stubGlobal("innerHeight", 768);
    const scrollBy = vi.fn();
    vi.stubGlobal("scrollBy", scrollBy);
    followParts([part(451), part(606)], false);
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it("follows a run, and gives a learner working by hand no scroll", { timeout: 120000 }, () => {
    offsets({}, 40);
    vi.stubGlobal("innerHeight", 100);
    const scrollBy = vi.fn();
    vi.stubGlobal("scrollBy", scrollBy);
    // Every element reports a top of 0, but the window is 100 px tall and the parts are 40 px each: nothing
    // to follow until offsets put the control far down.
    Object.defineProperty(HTMLElement.prototype, "offsetTop", {
      configurable: true,
      get(this: HTMLElement) {
        return this.tagName === "BUTTON" ? 900 : 300;
      },
    });
    app();
    fireEvent.click(screen.getByRole("radio", { name: FIXED.modeStepByStep }));
    const first = document.querySelector<HTMLButtonElement>("[role='group'] button")!;
    fireEvent.click(first);
    advance(1000);
    expect(scrollBy).not.toHaveBeenCalled();
    cleanup();
    app();
    fireEvent.click(watch());
    advance(100);
    expect(scrollBy).toHaveBeenCalled();
  });
});

describe("the step screen's two columns", () => {
  it("puts the Preset choice, label, and picture in the side area, and the Method choice and Stage in the work area", () => {
    app();
    fireEvent.click(screen.getByRole("radio", { name: FIXED.modeStepByStep }));
    const side = document.querySelector(".dcc-step-side")!;
    const work = document.querySelector(".dcc-step-work")!;
    const back = document.querySelector(".dcc-step-back")!;
    expect(within(side as HTMLElement).getByRole("radiogroup", { name: "Preset" })).toBeInTheDocument();
    expect(within(side as HTMLElement).getByTestId("step-preset-label")).toBeInTheDocument();
    expect(within(side as HTMLElement).getByTestId("step-diagram")).toBeInTheDocument();
    expect(within(work as HTMLElement).getByRole("radiogroup", { name: "Method" })).toBeInTheDocument();
    expect(within(work as HTMLElement).getByRole("heading", { level: 2 })).toBeInTheDocument();
    expect(within(back as HTMLElement).getByRole("button", { name: "Back to the Live calculator" })).toBeInTheDocument();
    // Today's order for one column: side, work, back.
    const follows = Node.DOCUMENT_POSITION_FOLLOWING;
    expect(side.compareDocumentPosition(work) & follows).toBeTruthy();
    expect(work.compareDocumentPosition(back) & follows).toBeTruthy();
  });

  it("orders the end screen: Your path, the rung, Ghost Voltage's end row, then the two columns, then the link and Back", () => {
    app();
    runToEnd();
    const order = [
      screen.getByRole("heading", { level: 2, name: "Your path" }),
      document.querySelector('[data-band="rung"]')!,
      screen.getByTestId("step-end-ghost-row"),
      document.querySelector(".dcc-end-left")!,
      document.querySelector(".dcc-end-side")!,
      document.querySelector(".dcc-end-foot")!,
    ];
    for (let i = 1; i < order.length; i++) {
      expect(order[i - 1]!.compareDocumentPosition(order[i]!) & Node.DOCUMENT_POSITION_FOLLOWING, `part ${i}`).toBeTruthy();
    }
    // Commit 6: the picture is the first thing in the side column, above the Preset choice.
    const side = document.querySelector(".dcc-end-side") as HTMLElement;
    expect(side.firstElementChild).toBe(within(side).getByTestId("step-diagram"));
    expect(within(side).getByRole("radiogroup", { name: "Preset" })).toBeInTheDocument();
    const left = document.querySelector(".dcc-end-left") as HTMLElement;
    for (const id of ["step-end-path", "step-end-answer", "step-end-citation", "step-end-hint"]) {
      expect(within(left).getByTestId(id)).toBeInTheDocument();
    }
    // The link and Back come after the picture, in their own row below both columns.
    const foot = document.querySelector(".dcc-end-foot") as HTMLElement;
    expect(within(foot).getByTestId("sentinel-link")).toBeInTheDocument();
    expect(within(foot).getByRole("button", { name: "Back to the Live calculator" })).toBeInTheDocument();
  });
});
