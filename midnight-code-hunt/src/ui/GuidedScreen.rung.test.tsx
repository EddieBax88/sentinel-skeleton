// Uses fictional fixtures only. Not real NEC content.
// Requirements 9 and 10 (trail-rung spec): the rung on the Guided screens and where intervals start.
import { AudioProvider } from "@sentinel/ghost-voltage";
import { act, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { guidedKeywordSectionWhyDrill } from "../../test/fixtures/guidedDrills";
import { openGuidedToc, pick, renderApp, walkGuidedToc } from "../../test/support/appHarness";
import { countingClock, fakeSound } from "../../test/support/resultHarness";
import { FIXED } from "../copy/strings";

const items = () => [...document.querySelectorAll<HTMLElement>("ol[data-rung] > li.tr-step")];
const badges = () => items().map((li) => li.querySelector(".tr-badge")!.textContent);
const labels = () => items().map((li) => li.firstElementChild!.textContent);
const meter = () => document.querySelector(".tr-meter")!.textContent;

describe("MU-D14: intervals on the Guided screens", () => {
  it("the Guided end screen starts exactly the sweep interval and cancels it", async () => {
    const clock = countingClock();
    const { user } = renderApp({ drills: [guidedKeywordSectionWhyDrill], clock });
    await openGuidedToc(user);
    await walkGuidedToc(user);
    // The whole Guided run starts no interval.
    expect(clock.started).toEqual([]);
    expect(clock.active()).toBe(0);
    await user.click(screen.getByRole("button", { name: FIXED.showFullPathButton }));
    expect(clock.started).toEqual([150]);
    expect(clock.active()).toBe(1);
    act(() => clock.advance(150 * 10));
    expect(clock.started).toEqual([150]);
    expect(clock.active()).toBe(0);
  });

  it("the Guided end screen cancels the interval when the user leaves early", async () => {
    const clock = countingClock();
    const { user } = renderApp({ drills: [guidedKeywordSectionWhyDrill], clock });
    await openGuidedToc(user);
    await walkGuidedToc(user);
    await user.click(screen.getByRole("button", { name: FIXED.showFullPathButton }));
    act(() => clock.advance(150 * 2));
    expect(clock.active()).toBe(1);
    await user.click(screen.getByRole("button", { name: FIXED.backButton }));
    expect(clock.active()).toBe(0);
  });
});


describe("MU-D5b: the rung on the Guided drill screen", () => {
  it("shows one open contact for the click that awaits a pick, with no pick text", async () => {
    const { user } = renderApp({ drills: [guidedKeywordSectionWhyDrill] });
    await openGuidedToc(user);
    expect(labels()).toEqual(["Keyword"]);
    expect(badges()).toEqual(["Open"]);
    const waiting = items()[0]!;
    expect(waiting.children).toHaveLength(3);
    expect([...waiting.children].map((c) => c.tagName.toLowerCase())).toEqual(["span", "span", "svg"]);
    expect(waiting.children[0]!.textContent).toBe("Keyword");
    expect(waiting.children[1]!.classList.contains("tr-badge")).toBe(true);
  });

  it("closes a right pick's contact and plays a relay click when Audio is On", async () => {
    const sound = fakeSound();
    const { user } = renderApp({ drills: [guidedKeywordSectionWhyDrill], wrap: (children) => <AudioProvider engine={sound.engine}>{children}</AudioProvider> });
    expect(screen.getByRole("switch", { name: "Audio" })).toBeChecked();
    await openGuidedToc(user);
    await pick(user, "Keyword", "Fictional gadgets");
    expect(labels()).toEqual(["Keyword", "Chapter"]);
    expect(badges()).toEqual(["Closed", "Open"]);
    expect(items()[0]!.dataset.state).toBe("closed");
    expect(items()[0]!.children[1]!.textContent).toBe("Fictional gadgets");
    expect(sound.cues()).toEqual(["relay"]);
  });

  it("leaves a wrong pick's contact Open, plays the drop, and shows no correct option and no fix word", async () => {
    const sound = fakeSound();
    const { user } = renderApp({ drills: [guidedKeywordSectionWhyDrill], wrap: (children) => <AudioProvider engine={sound.engine}>{children}</AudioProvider> });
    expect(screen.getByRole("switch", { name: "Audio" })).toBeChecked();
    await openGuidedToc(user);
    await pick(user, "Keyword", "Fictional gadgets");
    const chapters = within(screen.getAllByRole("group", { name: "Chapter" }).at(-1)!).getAllByRole("button");
    await user.click(chapters[0]!);
    expect(badges()).toEqual(["Closed", "Open"]);
    expect(items()).toHaveLength(2);
    expect(sound.cues()).toEqual(["relay", "drop"]);
    const rungText = document.querySelector(".tr-rung")!.textContent ?? "";
    expect(rungText).not.toContain("Ch 4 Use: equipment");
    expect(rungText).not.toMatch(/Right pick|Fix step/i);
    expect(items()[1]!.children[1]!.classList.contains("tr-badge")).toBe(true);
  });

  // Founder change of Nov 30, 2026: the last Guided pick lights the rung in place, as a still picture.
  it("keeps the rung dim and the page dark while the path is still open", async () => {
    const { user } = renderApp({ drills: [guidedKeywordSectionWhyDrill] });
    await openGuidedToc(user);
    await pick(user, "Keyword", "Fictional gadgets");
    expect(document.querySelector(".tr-light")!.getAttribute("data-lit")).toBe("false");
    expect(screen.getByText(FIXED.lightUnlitWord)).toBeInTheDocument();
    expect(meter()).toBe("0 V");
    expect(document.querySelector(".mch-app")!.getAttribute("data-energized")).toBe("false");
  });

  it("closes one contact for each accepted pick and lights the rung when the last pick closes the path", async () => {
    const { user } = renderApp({ drills: [guidedKeywordSectionWhyDrill] });
    await openGuidedToc(user);
    await walkGuidedToc(user);
    expect(badges()).toEqual([...Array(6).fill("Closed")]);
    expect(items()).toHaveLength(6);
    expect(document.querySelector(".tr-light")!.getAttribute("data-lit")).toBe("true");
    expect(screen.queryByText(FIXED.lightUnlitWord)).toBeNull();
    expect(meter()).toContain(FIXED.meterLitReading);
    expect(document.querySelector(".mch-app")!.getAttribute("data-energized")).toBe("true");
    const text = document.querySelector(".tr-rung")!.textContent ?? "";
    expect(text).not.toMatch(/\d+\s+of\s+\d+/i);
  });

  it("plays no cue with Audio Off", async () => {
    const sound = fakeSound();
    const { user } = renderApp({ drills: [guidedKeywordSectionWhyDrill], wrap: (children) => <AudioProvider engine={sound.engine}>{children}</AudioProvider> });
    await user.click(screen.getByRole("switch", { name: "Audio" }));
    await openGuidedToc(user);
    await pick(user, "Keyword", "Fictional gadgets");
    await pick(user, "Chapter", "Ch 4 Use: equipment");
    expect(sound.cues()).toEqual([]);
  });

  it("adds no heading, live region, or control, and keeps the focus rules", async () => {
    const { user } = renderApp({ drills: [guidedKeywordSectionWhyDrill] });
    await openGuidedToc(user);
    const headings = document.querySelectorAll("h1, h2, h3").length;
    const live = document.querySelectorAll("[aria-live]").length;
    const rung = document.querySelector(".tr-rung")!;
    expect(rung.querySelectorAll("h1,h2,h3,button,a,input,select,textarea,[tabindex],[aria-live]")).toHaveLength(0);
    expect(document.querySelectorAll("h1, h2, h3").length).toBe(headings);
    expect(document.querySelectorAll("[aria-live]").length).toBe(live);
    // Focus moves to the next step heading after a correct pick, as before.
    await pick(user, "Keyword", "Fictional gadgets");
    expect(screen.getByRole("heading", { level: 2, name: FIXED.stepChapter })).toHaveFocus();
    // And stays on the option after a wrong pick.
    const chapters = within(screen.getAllByRole("group", { name: "Chapter" }).at(-1)!).getAllByRole("button");
    await user.click(chapters[0]!);
    expect(chapters[0]!).toHaveFocus();
  });
});

describe("MU-D22: the contact that awaits a pick", () => {
  it("holds a label span and a badge span and no pick span, and the shipped selector finds no badge", async () => {
    const { user } = renderApp({ drills: [guidedKeywordSectionWhyDrill] });
    await openGuidedToc(user);
    const waiting = items()[0]!;
    const spans = [...waiting.children].filter((c) => c.tagName === "SPAN");
    expect(spans).toHaveLength(2);
    expect(spans[0]!.textContent).toBe("Keyword");
    expect(spans[1]!.classList.contains("tr-badge")).toBe(true);
    // E93: the selector of SpanishTerms.shipped.test.tsx never matches a badge.
    const matched = [...document.querySelectorAll("ol > li > span:nth-child(2):not(.tr-badge)")];
    expect(matched.every((el) => !el.classList.contains("tr-badge"))).toBe(true);
    expect(matched).not.toContain(spans[1]!);
  });
});
