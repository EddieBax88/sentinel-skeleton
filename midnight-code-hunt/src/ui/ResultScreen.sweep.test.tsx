// Uses fictional fixtures only. Not real NEC content.
// Requirements 3 and 4 (trail-rung spec): the sweep on the Timed result, with a fake clock and a fake audio engine.
import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { articleWithPartsDrill } from "../../test/fixtures/fixtureDrills";
import { gradePicks } from "../../test/support/attempts";
import { names } from "../../test/support/namesIndex";
import { renderResult } from "../../test/support/resultHarness";
import { ANNOUNCE, FIXED } from "../copy/strings";

const GOOD = ["Fictional gizmo wiring", "Chapter 4", "Article 481", "Part II", "481.12"];
const BROKEN = ["Fictional gizmo wiring", "Chapter 4", "Article 482"];
const ctx = (picks: readonly string[]) => ({ drill: articleWithPartsDrill, method: "toc" as const, names, picks });
const model = (picks: readonly string[]) => gradePicks(articleWithPartsDrill, "toc", picks);

const items = () => [...document.querySelectorAll<HTMLElement>("ol > li.tr-step")];
const shapes = () => items().map((li) => li.querySelector(".tr-contact")!.getAttribute("data-shape"));
const meter = () => document.querySelector(".tr-meter")!.textContent;
const lit = () => document.querySelector(".tr-light")!.getAttribute("data-lit");

afterEach(() => {
  vi.unstubAllGlobals();
});

function reduceMotion(on: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: on && /prefers-reduced-motion:\s*reduce/.test(query),
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    onchange: null,
    dispatchEvent: () => false,
  }));
}

describe("MU-D2: the first render", () => {
  it("holds the banner, every contact word, and the fix line at once, before any tick", () => {
    const r = renderResult(model(BROKEN), { context: ctx(BROKEN) });
    expect(screen.getByText("Open circuit")).toBeInTheDocument();
    expect(items().map((li) => li.querySelector(".tr-badge")!.textContent)).toEqual([
      FIXED.contactClosed,
      FIXED.contactClosed,
      FIXED.contactFault,
      FIXED.contactNoPower,
      FIXED.contactNoPower,
    ]);
    expect(screen.getByText(/^Fix step 3/)).toBeInTheDocument();
    expect(screen.getByText(/^Right pick:/)).toBeInTheDocument();
    expect(r.clock.started).toEqual([150]);
  });

  it("moves focus to the heading and posts the announcement at mount, before any tick", () => {
    const r = renderResult(model(GOOD), { context: ctx(GOOD) });
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
    expect(r.announce).toHaveBeenCalledTimes(1);
    expect(r.announce).toHaveBeenCalledWith(ANNOUNCE.result(true, false, "0:30"));
    expect(meter()).toBe("0 V");
  });
});

describe("MU-D2: tick by tick", () => {
  it("energizes a lit rung one contact at a time, then lights the light", () => {
    const r = renderResult(model(GOOD), { context: ctx(GOOD) });
    expect(shapes()).toEqual(Array(5).fill("unpowered"));
    expect(lit()).toBe("false");
    expect(screen.getByText(FIXED.lightUnlitWord)).toBeInTheDocument();
    expect(meter()).toBe("0 V");
    const seen: string[][] = [];
    for (let k = 1; k <= 5; k += 1) {
      r.advance(150);
      seen.push(shapes() as string[]);
      expect(meter()).toBe("0 V");
      expect(lit()).toBe("false");
    }
    expect(seen.map((s) => s.filter((x) => x === "closed").length)).toEqual([1, 2, 3, 4, 5]);
    r.advance(150);
    expect(shapes()).toEqual(Array(5).fill("closed"));
    expect(lit()).toBe("true");
    expect(meter()).toBe("120 V Energized");
    expect(screen.queryByText(FIXED.lightUnlitWord)).toBeNull();
    expect(r.clock.active()).toBe(0);
  });

  it("halts at the fault, with later contacts still without power", () => {
    const r = renderResult(model(BROKEN), { context: ctx(BROKEN) });
    r.advance(150);
    r.advance(150);
    expect(shapes()).toEqual(["closed", "closed", "unpowered", "unpowered", "unpowered"]);
    expect(meter()).toBe("0 V");
    r.advance(150);
    expect(shapes()).toEqual(["closed", "closed", "fault", "unpowered", "unpowered"]);
    expect(meter()).toBe("0 V Open at step 3");
    expect(lit()).toBe("false");
    expect(screen.getByText(FIXED.lightUnlitWord)).toBeInTheDocument();
    expect(r.clock.active()).toBe(0);
    r.advance(5000);
    expect(shapes()).toEqual(["closed", "closed", "fault", "unpowered", "unpowered"]);
  });

  it("stops the interval when the screen goes away", () => {
    const r = renderResult(model(GOOD), { context: ctx(GOOD) });
    r.advance(300);
    expect(r.clock.active()).toBe(1);
    r.unmount();
    expect(r.clock.active()).toBe(0);
  });

  it("does not delay the buttons: they work before the sweep ends", async () => {
    const r = renderResult(model(GOOD), { context: ctx(GOOD) });
    screen.getByRole("button", { name: FIXED.tryAgainButton }).click();
    expect(r.onTryAgain).toHaveBeenCalledTimes(1);
  });
});

describe("MU-D2: sound", () => {
  it("plays one relay click for each closed contact and a tone on the last tick, with Sound On", () => {
    const r = renderResult(model(GOOD), { context: ctx(GOOD), soundOn: true });
    expect(r.sound.cues()).toEqual([]);
    r.advance(150 * 6);
    expect(r.sound.cues()).toEqual(["relay", "relay", "relay", "relay", "relay", "tone"]);
  });

  it("plays a click for each closed contact and the drop at the fault", () => {
    const r = renderResult(model(BROKEN), { context: ctx(BROKEN), soundOn: true });
    r.advance(150 * 4);
    expect(r.sound.cues()).toEqual(["relay", "relay", "drop"]);
  });

  it("plays each cue at its own tick", () => {
    const r = renderResult(model(BROKEN), { context: ctx(BROKEN), soundOn: true });
    r.advance(150);
    expect(r.sound.cues()).toEqual(["relay"]);
    r.advance(150);
    expect(r.sound.cues()).toEqual(["relay", "relay"]);
    r.advance(150);
    expect(r.sound.cues()).toEqual(["relay", "relay", "drop"]);
  });

  it("plays no cue with Sound Off, and never touches the engine", () => {
    const r = renderResult(model(GOOD), { context: ctx(GOOD) });
    r.advance(150 * 8);
    expect(r.sound.calls).toEqual([]);
  });
});

describe("MU-D2: reduced motion", () => {
  it("shows the final state at once, with the final light and meter text, and starts no interval", () => {
    reduceMotion(true);
    const r = renderResult(model(GOOD), { context: ctx(GOOD) });
    expect(shapes()).toEqual(Array(5).fill("closed"));
    expect(lit()).toBe("true");
    expect(meter()).toBe("120 V Energized");
    expect(r.clock.started).toEqual([]);
    r.advance(5000);
    expect(meter()).toBe("120 V Energized");
  });

  it("shows the final broken state at once", () => {
    reduceMotion(true);
    const r = renderResult(model(BROKEN), { context: ctx(BROKEN) });
    expect(shapes()).toEqual(["closed", "closed", "fault", "unpowered", "unpowered"]);
    expect(meter()).toBe("0 V Open at step 3");
    expect(screen.getByText(FIXED.lightUnlitWord)).toBeInTheDocument();
    expect(r.clock.started).toEqual([]);
  });

  it("plays only the final tone or drop, once, with Sound On", () => {
    reduceMotion(true);
    const lit1 = renderResult(model(GOOD), { context: ctx(GOOD), soundOn: true });
    lit1.advance(5000);
    expect(lit1.sound.cues()).toEqual(["tone"]);
    lit1.unmount();
    const broken = renderResult(model(BROKEN), { context: ctx(BROKEN), soundOn: true });
    broken.advance(5000);
    expect(broken.sound.cues()).toEqual(["drop"]);
  });
});
