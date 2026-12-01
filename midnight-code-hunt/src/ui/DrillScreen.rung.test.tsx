// Uses fictional fixtures only. Not real NEC content.
// Requirement 10 criteria 1 to 5 and 12 to 13 (trail-rung spec): the rung on the Timed drill screen.
import { AudioProvider } from "@sentinel/ghost-voltage";
import { act, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { articleWithPartsDrill, indexSubdivisionDrill } from "../../test/fixtures/fixtureDrills";
import { guidedKeywordSectionWhyDrill } from "../../test/fixtures/guidedDrills";
import {
  checkButton,
  openGuidedToc,
  openTimed,
  pick,
  renderApp,
  walkArticle,
} from "../../test/support/appHarness";
import { countingClock, fakeSound } from "../../test/support/resultHarness";
import { FIXED } from "../copy/strings";
import { CHAPTER_LABELS } from "../logic/chapters";

const items = () => [...document.querySelectorAll<HTMLElement>("ol[data-rung] > li.tr-step")];
const badges = () => items().map((li) => li.querySelector(".tr-badge")!.textContent);
const labels = () => items().map((li) => li.firstElementChild!.textContent);
const picksShown = () => items().map((li) => li.children[1]!.textContent);
const meter = () => document.querySelector(".tr-meter")!.textContent;

describe("MU-D5: the rung builds as picks are made on the Timed drill screen", () => {
  it("adds one contact reading Open for each pick, with its label and pick, and no verdict", async () => {
    const { user } = renderApp();
    await openTimed(user);
    expect(items()).toHaveLength(0);
    await pick(user, "Keyword", "Fictional gizmo wiring");
    expect(labels()).toEqual(["Keyword"]);
    expect(badges()).toEqual(["Open"]);
    await pick(user, "Chapter", "Ch 4 Use: equipment");
    await pick(user, "Article", "Article 481");
    expect(labels()).toEqual(["Keyword", "Chapter", "Article"]);
    expect(picksShown()).toEqual(["Fictional gizmo wiring", "Ch 4 Use: equipment", "Article 481"]);
    expect(badges()).toEqual(["Open", "Open", "Open"]);
    expect(items().map((li) => li.dataset.state)).toEqual(["open", "open", "open"]);
    expect(items().map((li) => li.querySelector(".tr-contact")!.getAttribute("data-shape"))).toEqual(["open", "open", "open"]);
  });

  it("updates to the current picks when a pick is changed", async () => {
    const { user } = renderApp();
    await openTimed(user);
    await walkArticle(user);
    expect(items()).toHaveLength(5);
    // Changing the Article clears every later pick.
    await pick(user, "Article", "Article 482");
    expect(labels()).toEqual(["Keyword", "Chapter", "Article"]);
    expect(picksShown().at(-1)).toBe("Article 482");
    await pick(user, "Chapter", CHAPTER_LABELS[2]!);
    expect(labels()).toEqual(["Keyword", "Chapter"]);
  });

  it("updates to the current picks when the Method changes", async () => {
    const { user } = renderApp({ drills: [indexSubdivisionDrill] });
    await openTimed(user, indexSubdivisionDrill);
    await pick(user, "Keyword", "Fictional gadgets");
    expect(items()).toHaveLength(1);
    await user.click(screen.getByRole("radio", { name: /Table of Contents Lookup/ }));
    expect(items()).toHaveLength(0);
  });

  it("shows no state word other than Open, an unlit light with Not reached, and a 0 V meter with no word, before Check", async () => {
    const sound = fakeSound();
    const { user } = renderApp({ wrap: (children) => <AudioProvider engine={sound.engine}>{children}</AudioProvider> });
    expect(screen.getByRole("switch", { name: "Audio" })).toBeChecked();
    await openTimed(user);
    await walkArticle(user);
    expect(badges()).toEqual(Array(5).fill("Open"));
    const text = document.querySelector(".tr-rung")!.textContent ?? "";
    for (const word of [FIXED.contactClosed, FIXED.contactFault, FIXED.contactNoPower, FIXED.overallCorrect]) {
      expect(text).not.toContain(word);
    }
    expect(document.querySelector(".tr-light")!.getAttribute("data-lit")).toBe("false");
    expect(screen.getByText(FIXED.lightUnlitWord)).toBeInTheDocument();
    expect(meter()).toBe("0 V");
    expect(sound.cues()).toEqual([]);
    expect(document.body.textContent).not.toMatch(/\bat step\b|\bFix step\b/i);
  });

  it("shows no text of an option the user has not picked", async () => {
    const { user } = renderApp();
    await openTimed(user);
    await pick(user, "Keyword", "Fictional gizmo wiring");
    const chapters = within(screen.getByRole("group", { name: "Chapter" })).getAllByRole("button");
    const rungText = document.querySelector(".tr-rung")!.textContent ?? "";
    for (const b of chapters) expect(rungText).not.toContain((b.textContent ?? "").trim());
    await pick(user, "Chapter", "Ch 4 Use: equipment");
    const articles = within(screen.getByRole("group", { name: "Article" })).getAllByRole("button");
    const later = document.querySelector(".tr-rung")!.textContent ?? "";
    for (const b of articles) {
      const t = (b.textContent ?? "").trim();
      expect(later).not.toContain(t);
    }
  });

  it("leaves the Timer, the Check rule, and grading as they were", async () => {
    const clock = countingClock();
    const { user } = renderApp({ clock });
    await openTimed(user);
    expect(screen.getByTestId("timer")).toHaveTextContent("2:00");
    expect(checkButton()).toBeDisabled();
    await walkArticle(user);
    expect(checkButton()).toBeEnabled();
    act(() => clock.advance(5000));
    expect(screen.getByTestId("timer")).toHaveTextContent("1:55");
    // The rung starts no interval of its own on the drill screen: only the Timer runs.
    expect(clock.started).toEqual([250]);
    await user.click(checkButton());
    expect(screen.getByText(FIXED.overallCorrect)).toBeInTheDocument();
  });
});

describe("MU-D23: one label for each contact on every screen", () => {
  const rungLabels = () => [...document.querySelectorAll<HTMLElement>("ol[data-rung] > li.tr-step")].map((li) => li.firstElementChild!.textContent);

  it("shows the same label for each contact on the Timed drill screen and on the result screen", async () => {
    const { user } = renderApp({ drills: [indexSubdivisionDrill] });
    await openTimed(user, indexSubdivisionDrill);
    await user.click(screen.getByRole("radio", { name: /Index Keyword Lookup/ }));
    const picks = ["Fictional gadgets", "Gadgets, spare, 555.4", "555.4", "555.4(B)", "555.4(B)(2)"];
    const groups = ["Keyword", "Index entry", "Number the Index gives", "Section", "Section"];
    for (let i = 0; i < picks.length; i += 1) {
      await pick(user, groups[i]!, picks[i]!);
      if (i < picks.length - 1) {
        // The label on the drill screen at the last pick matches what the result will show.
      }
    }
    const onDrill = rungLabels();
    await user.click(checkButton());
    const onResult = rungLabels();
    expect(onDrill).toEqual(onResult);
    expect(onResult).toEqual(["Keyword", "Index", "Section", "Section", "Section"]);
  });

  it("labels 250.66-style Index picks the same on the Guided drill screen and the Guided end screen", async () => {
    const { user } = renderApp({ drills: [guidedKeywordSectionWhyDrill] });
    await openGuidedToc(user);
    await user.click(screen.getByRole("radio", { name: /Index Keyword Lookup/ }));
    await pick(user, "Keyword", "Fictional gadgets");
    await pick(user, "Index entry", "Gadgets, spare, 555.4");
    await pick(user, "Number the Index gives", "555.4");
    await pick(user, "Section", "555.4(B)");
    await pick(user, "Section", "555.4(B)(2)");
    const onGuided = rungLabels();
    await user.click(screen.getByRole("button", { name: FIXED.showFullPathButton }));
    const onEnd = rungLabels();
    expect(onGuided).toEqual(onEnd);
    expect(onEnd).toEqual(["Keyword", "Index", "Section", "Section", "Section"]);
    expect(onEnd.filter((l) => l === "Index")).toHaveLength(1);
  });
});
