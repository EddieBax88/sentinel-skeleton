// Uses fictional fixtures only. Not real NEC content.
// Requirement 9 (trail-rung spec): the rung on the Guided end screen.
import { AudioProvider, useAudio } from "@sentinel/ghost-voltage";
import { act, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  guidedAllWhyPartsDrill,
  guidedIndexClicksWhyDrill,
  guidedTableWhyDrill,
} from "../../test/fixtures/guidedDrills";
import { countingClock, fakeSound, type ActiveClock, type FakeSound } from "../../test/support/resultHarness";
import { FIXED, PROSE } from "../copy/strings";
import type { DrillRecord, MethodId } from "../model/types";
import { GuidedEndScreen } from "./GuidedEndScreen";
import { AnnouncerContext, ClockContext } from "./providers";
import { useEffect } from "react";

const PARTS_PICKS = ["Fictional gizmo wiring", "Chapter 4", "Article 481", "Part II", "481.12"];
const INDEX_PICKS = ["Fictional gadgets", "Gadgets, spare, 555.4", "555.4", "555.4(B)", "555.4(B)(2)"];
const TABLE_PICKS = ["Fictional sprocket sizes", "Chapter 9", "Table 99"];

function SoundOn({ on }: { on: boolean }) {
  const { setOn } = useAudio();
  useEffect(() => {
    setOn(on);
    // Runs once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

function showEnd(
  drill: DrillRecord,
  picks: readonly string[],
  options: { method?: MethodId; soundOn?: boolean; clock?: ActiveClock; sound?: FakeSound } = {},
) {
  const clock = options.clock ?? countingClock();
  const sound = options.sound ?? fakeSound();
  const view = render(
    <ClockContext.Provider value={clock}>
      <AnnouncerContext.Provider value={() => {}}>
        <AudioProvider engine={sound.engine}>
          <SoundOn on={options.soundOn === true} />
          <h1>Heading</h1>
          <GuidedEndScreen
            drill={drill}
            method={options.method ?? "toc"}
            picks={picks}
            onRunTimed={() => {}}
            onBack={() => {}}
          />
        </AudioProvider>
      </AnnouncerContext.Provider>
    </ClockContext.Provider>,
  );
  return { ...view, clock, sound, advance: (ms: number) => act(() => clock.advance(ms)) };
}

const contacts = () => [...document.querySelectorAll<HTMLElement>("ol > li.tr-step")];
const shapes = () => contacts().map((li) => li.querySelector(".tr-contact")!.getAttribute("data-shape"));
const meter = () => document.querySelector(".tr-meter")!.textContent;
const follows = (a: Element, b: Element) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("MU-D4: the rung on the Guided end screen", () => {
  it("shows one closed contact for each accepted pick, in click order, with the same label and pick as the path list", () => {
    const r = showEnd(guidedAllWhyPartsDrill, PARTS_PICKS);
    r.advance(150 * 8);
    const items = contacts();
    expect(items).toHaveLength(5);
    expect(items.map((li) => li.firstElementChild!.textContent)).toEqual([
      FIXED.stepKeyword,
      FIXED.stepChapter,
      FIXED.stepArticle,
      FIXED.stepPart,
      FIXED.stepSection,
    ]);
    expect(items.map((li) => li.dataset.state)).toEqual(Array(5).fill("closed"));
    expect(shapes()).toEqual(Array(5).fill("closed"));
    expect(items.map((li) => li.querySelector(".tr-badge")!.textContent)).toEqual(Array(5).fill(FIXED.contactClosed));
    const list = screen.getAllByRole("list").find((l) => !l.hasAttribute("data-rung"))!;
    const rows = within(list).getAllByRole("listitem");
    rows.forEach((row, i) => {
      expect(items[i]!.children[0]!.textContent).toBe(row.children[0]!.textContent);
      expect(items[i]!.children[1]!.textContent).toBe(row.children[1]!.textContent);
    });
  });

  it("makes the two clicks of the Index step two contacts", () => {
    const r = showEnd(guidedIndexClicksWhyDrill, INDEX_PICKS, { method: "index" });
    r.advance(150 * 8);
    expect(contacts().map((li) => li.firstElementChild!.textContent)).toEqual([
      FIXED.stepKeyword,
      FIXED.stepIndex,
      FIXED.stepSection,
      FIXED.stepSection,
      FIXED.stepSection,
    ]);
  });

  it("lights the light and reads 120 V Energized once the sweep ends", () => {
    const r = showEnd(guidedAllWhyPartsDrill, PARTS_PICKS);
    r.advance(150 * 8);
    expect(document.querySelector(".tr-light")!.getAttribute("data-lit")).toBe("true");
    expect(meter()).toBe("120 V Energized");
    expect(screen.queryByText(FIXED.lightUnlitWord)).toBeNull();
    expect(screen.getByText(FIXED.lightLabel, { selector: ".tr-light-label" })).toBeInTheDocument();
  });

  it("puts the intro line in Ghost Voltage's bubble, then the rung, above the path list", () => {
    showEnd(guidedAllWhyPartsDrill, PARTS_PICKS);
    const intro = screen.getByText(PROSE.guidedEndIntro);
    const rung = document.querySelector(".tr-rung")!;
    const pathList = screen.getAllByRole("list").find((l) => !l.hasAttribute("data-rung"))!;
    const section = screen.getByRole("region", { name: FIXED.guidedEndHeading });
    // The intro sits in the bubble of Ghost Voltage.
    const say = intro.closest(".gv-say")!;
    expect(say.querySelector(".mch-bubble")!.contains(intro)).toBe(true);
    expect(say.textContent).toContain(FIXED.ghostName);
    // The block after the bubble is the replay block, and its first child is the rung.
    const replay = say.nextElementSibling!;
    expect(replay.classList.contains("mch-replay")).toBe(true);
    expect(replay.firstElementChild).toBe(rung);
    expect(follows(intro, rung)).toBe(true);
    expect(follows(rung, pathList)).toBe(true);
    expect(section.contains(rung)).toBe(true);
  });

  it("keeps the path list, the answer, the citation, the hint, the link, and the buttons", () => {
    showEnd(guidedAllWhyPartsDrill, PARTS_PICKS);
    expect(screen.getByText(/names the made-up gizmo topic/)).toBeInTheDocument();
    expect(screen.getByText(FIXED.answerLabel, { selector: "dt" })).toBeInTheDocument();
    expect(screen.getByText(FIXED.citationLabel)).toBeInTheDocument();
    expect(screen.getByText(FIXED.hintLabel)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: FIXED.sentinelLinkText })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: FIXED.runTimedButton })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: FIXED.backButton })).toBeInTheDocument();
  });

  it("does not make the row line a contact", () => {
    const r = showEnd(guidedTableWhyDrill, TABLE_PICKS);
    r.advance(150 * 8);
    expect(contacts()).toHaveLength(3);
    expect(document.querySelectorAll("ol[data-rung] > li.tr-note")).toHaveLength(0);
    const list = screen.getAllByRole("list").find((l) => !l.hasAttribute("data-rung"))!;
    expect(within(list).getAllByRole("listitem")).toHaveLength(4);
  });

  it("shows no banner, no fix line, and no step words", () => {
    const r = showEnd(guidedAllWhyPartsDrill, PARTS_PICKS);
    r.advance(150 * 8);
    expect(screen.queryByText(FIXED.overallCorrect)).toBeNull();
    expect(screen.queryByText(FIXED.bannerCorrectLine)).toBeNull();
    expect(screen.queryByText(/Right pick/)).toBeNull();
    expect(document.body.textContent).not.toMatch(/\bat step\b|\bFix step\b/i);
  });

  it("writes nothing to storage and reads no best time", () => {
    const calls: string[] = [];
    for (const name of ["getItem", "setItem", "removeItem", "clear"] as const) {
      const original = Storage.prototype[name] as (...a: unknown[]) => unknown;
      vi.spyOn(Storage.prototype, name).mockImplementation(function (this: Storage, ...args: unknown[]) {
        calls.push(`${name}:${String(args[0] ?? "")}`);
        return original.apply(this, args);
      } as never);
    }
    const r = showEnd(guidedAllWhyPartsDrill, PARTS_PICKS, { soundOn: true });
    r.advance(150 * 8);
    expect(calls).toEqual([]);
  });
});

describe("MU-D21: the sweep on the Guided end screen", () => {
  it("runs the same tick table as a correct Timed result", () => {
    const r = showEnd(guidedAllWhyPartsDrill, PARTS_PICKS);
    expect(shapes()).toEqual(Array(5).fill("unpowered"));
    expect(meter()).toBe("0 V");
    expect(r.clock.started).toEqual([150]);
    const closedCounts: number[] = [];
    for (let k = 1; k <= 5; k += 1) {
      r.advance(150);
      closedCounts.push(shapes().filter((s) => s === "closed").length);
      expect(meter()).toBe("0 V");
    }
    expect(closedCounts).toEqual([1, 2, 3, 4, 5]);
    r.advance(150);
    expect(meter()).toBe("120 V Energized");
    expect(document.querySelector(".tr-light")!.getAttribute("data-lit")).toBe("true");
    expect(r.clock.active()).toBe(0);
  });

  it("plays the same cues as a correct Timed result with Sound On: a click for each contact, then the tone", () => {
    const r = showEnd(guidedAllWhyPartsDrill, PARTS_PICKS, { soundOn: true });
    r.advance(150 * 6);
    expect(r.sound.cues()).toEqual(["relay", "relay", "relay", "relay", "relay", "tone"]);
  });

  it("plays no cue with Sound Off", () => {
    const r = showEnd(guidedAllWhyPartsDrill, PARTS_PICKS);
    r.advance(150 * 8);
    expect(r.sound.calls).toEqual([]);
  });

  it("under reduced motion shows the final state at once, starts no interval, and plays only the final tone", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: /prefers-reduced-motion:\s*reduce/.test(query),
      media: query,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      onchange: null,
      dispatchEvent: () => false,
    }));
    const r = showEnd(guidedAllWhyPartsDrill, PARTS_PICKS, { soundOn: true });
    expect(shapes()).toEqual(Array(5).fill("closed"));
    expect(meter()).toBe("120 V Energized");
    expect(r.clock.started).toEqual([]);
    r.advance(5000);
    expect(r.sound.cues()).toEqual(["tone"]);
  });

  it("stops the interval when the screen goes away", () => {
    const r = showEnd(guidedAllWhyPartsDrill, PARTS_PICKS);
    r.advance(300);
    expect(r.clock.active()).toBe(1);
    r.unmount();
    expect(r.clock.active()).toBe(0);
  });
});
