// Uses fictional fixtures only. Not real NEC content.
// Founder change of Nov 30, 2026: the end of a Guided path, Index captions, the Timed path-end line, and the card note.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { AudioProvider } from "@sentinel/ghost-voltage";
import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { movedArticleDrill } from "../../test/fixtures/fixtureDrills";
import { tryDrill } from "../../test/fixtures/tryDrill";
import {
  checkButton,
  guidedDrill,
  openGuidedToc,
  openTimed,
  pick,
  renderApp,
  toCorrectResult,
  walkArticle,
  walkGuidedToc,
} from "../../test/support/appHarness";
import { APP_ROOT } from "../../test/support/files";
import { fakeSound } from "../../test/support/resultHarness";
import { ANNOUNCE, FIXED, PROSE } from "../copy/strings";
import { CHAPTER_LABELS } from "../logic/chapters";
import { treeFor } from "../logic/stepEngine";

const app = () => document.querySelector(".mch-app")!;
const energized = () => app().getAttribute("data-energized");
const bubble = () => document.querySelector(".gv-say p[role='status']")!;
const mood = () => document.querySelector(".gv-say")!.getAttribute("data-mood");
const liveRegion = () => document.querySelector("[aria-live='polite']")!;
const lightLit = () => document.querySelector(".tr-light")!.getAttribute("data-lit");

function reduceMotion() {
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
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the end of a Guided path", () => {
  it("says the path is complete in the bubble and the live region, and Ghost Voltage is proud", async () => {
    const { user } = renderApp({ drills: [guidedDrill] });
    await openGuidedToc(user);
    await pick(user, "Keyword", "Fictional gadgets");
    expect(bubble().textContent).toContain(PROSE.guidedCorrectLine);
    expect(mood()).toBe("happy");

    await pick(user, "Chapter", CHAPTER_LABELS[4]!);
    await pick(user, "Article", "Article 555");
    await pick(user, "Section", "555.4");
    await pick(user, "Section", "555.4(B)");
    await pick(user, "Section", "555.4(B)(2)");
    expect(bubble().textContent).toContain(PROSE.guidedPathComplete);
    expect(bubble().textContent).not.toContain(PROSE.guidedCorrectLine);
    expect(liveRegion().textContent).toContain(PROSE.guidedPathComplete);
    expect(liveRegion().textContent).not.toContain(PROSE.guidedCorrectLine);
    expect(mood()).toBe("proud");

    expect(ANNOUNCE.guidedLast()).toBe(PROSE.guidedPathComplete);
    expect(ANNOUNCE.guidedLast("Why.")).toBe(`${PROSE.guidedPathComplete} Why.`);
  });

  it("plays one tone after the last relay click, with Audio On", async () => {
    const sound = fakeSound();
    const { user } = renderApp({
      drills: [guidedDrill],
      wrap: (children) => <AudioProvider engine={sound.engine}>{children}</AudioProvider>,
    });
    expect(screen.getByRole("switch", { name: "Audio" })).toBeChecked();
    await openGuidedToc(user);
    await walkGuidedToc(user);
    expect(sound.cues().slice(-2)).toEqual(["relay", "tone"]);
    expect(sound.cues().filter((cue) => cue === "tone")).toHaveLength(1);
  });

  it("lights the page at the last pick, and darkens it when the path opens again", async () => {
    const { user } = renderApp({ drills: [guidedDrill] });
    await openGuidedToc(user);
    await walkGuidedToc(user);
    expect(energized()).toBe("true");
    await user.click(screen.getByRole("radio", { name: /Index Keyword Lookup/ }));
    expect(energized()).toBe("false");
  });

  it("darkens the page when Back leaves the screen", async () => {
    const { user } = renderApp({ drills: [guidedDrill] });
    await openGuidedToc(user);
    await walkGuidedToc(user);
    expect(energized()).toBe("true");
    await user.click(screen.getByRole("button", { name: FIXED.backButton }));
    expect(energized()).toBe("false");
  });

  it("lights the Light and the page under reduced motion", async () => {
    reduceMotion();
    const { user } = renderApp({ drills: [guidedDrill] });
    await openGuidedToc(user);
    await walkGuidedToc(user);
    expect(lightLit()).toBe("true");
    expect(energized()).toBe("true");
  });

  it("lights the page at once for a correct Timed result under reduced motion", async () => {
    reduceMotion();
    const { user } = renderApp();
    await toCorrectResult(user);
    expect(energized()).toBe("true");
  });
});

describe("the Timed path-end line", () => {
  it("shows at a dead end without a Check click, sits before the Check button, and goes when a pick is open", async () => {
    const { user } = renderApp();
    await openTimed(user);
    expect(screen.queryByText(PROSE.timedPathEnd)).toBeNull();
    expect(checkButton().classList.contains("mch-check-ready")).toBe(false);

    await pick(user, "Keyword", "Fictional gizmo wiring");
    await pick(user, "Chapter", "Ch 4 Use: equipment");
    await pick(user, "Article", "Article 482");
    const line = screen.getByText(PROSE.timedPathEnd);
    expect(line.nextElementSibling).toBe(checkButton());
    expect(checkButton().classList.contains("mch-check-ready")).toBe(true);

    await pick(user, "Article", "Article 481");
    expect(screen.queryByText(PROSE.timedPathEnd)).toBeNull();
    expect(checkButton().classList.contains("mch-check-ready")).toBe(false);
  });

  it("shows the same line and class for a right path", async () => {
    const { user } = renderApp();
    await openTimed(user);
    await walkArticle(user);
    expect(screen.getByText(PROSE.timedPathEnd).nextElementSibling).toBe(checkButton());
    expect(checkButton().classList.contains("mch-check-ready")).toBe(true);
  });
});

describe("the Index captions", () => {
  it("shows a caption hidden from assistive tech above each Index group, with one heading and one click each", async () => {
    const { user } = renderApp({ drills: [tryDrill] });
    await user.click(screen.getByRole("button", { name: FIXED.tryGuidedButton }));
    const tree = treeFor(tryDrill, "index");
    const first = tree.find((o) => o.role === "correct")!;
    await pick(user, "Keyword", first.value);

    const entry = screen.getAllByRole("group", { name: FIXED.indexEntryGroup }).at(-1)!;
    const entryCaption = entry.previousElementSibling!;
    expect(entryCaption.tagName).toBe("P");
    expect(entryCaption.textContent).toBe(FIXED.indexEntryGroup);
    expect(entryCaption.getAttribute("aria-hidden")).toBe("true");

    const second = first.next!.find((o) => o.role === "correct")!;
    await pick(user, FIXED.indexEntryGroup, second.value);

    const number = screen.getAllByRole("group", { name: FIXED.indexNumberGroup }).at(-1)!;
    const numberCaption = number.previousElementSibling!;
    expect(numberCaption.tagName).toBe("P");
    expect(numberCaption.textContent).toBe(FIXED.indexNumberGroup);
    expect(numberCaption.getAttribute("aria-hidden")).toBe("true");
    expect(number.closest("section")!.querySelectorAll("h1, h2, h3, h4")).toHaveLength(1);
  });
});

describe("the edition note on a drill card", () => {
  it("has the card note class and sits inside its card", () => {
    renderApp({ drills: [movedArticleDrill] });
    const note = screen.getByText(FIXED.movedLabel);
    expect(note.classList.contains("mch-card-note")).toBe(true);
    const card = note.closest("li");
    expect(card).not.toBeNull();
    expect(card!.classList.contains("mch-card")).toBe(true);
  });

  it("is ordered after the buttons, and the card keeps its buttons at the start", () => {
    const css = readFileSync(join(APP_ROOT, "src", "styles", "index.css"), "utf8");
    expect(css).toMatch(/\.mch-card-note\s*\{[^}]*order:\s*3;/);
    // Requirement change of Dec 2026: the card is one compact row at every width (label left, buttons
    // right), and the note takes its own line under both.
    expect(css).toMatch(/\.mch-card-note\s*\{\s*flex-basis:\s*100%;/);
    expect(css).toMatch(/\.mch-card\s*\{[^}]*justify-content:\s*space-between;/);
  });
});
