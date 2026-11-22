// Uses fictional fixtures only. Not real NEC content.
// Requirement 3 (trail-rung spec): the Timed result as a rung.
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  articleWithPartsDrill,
  chapter9TableDrill,
  movedArticleDrill,
} from "../../test/fixtures/fixtureDrills";
import { guidedAllWhyPartsDrill } from "../../test/fixtures/guidedDrills";
import { gradePicks } from "../../test/support/attempts";
import { names } from "../../test/support/namesIndex";
import { renderResult } from "../../test/support/resultHarness";
import { FIXED, PROSE } from "../copy/strings";
import type { DrillRecord } from "../model/types";

const GOOD = ["Fictional gizmo wiring", "Chapter 4", "Article 481", "Part II", "481.12"];
const BROKEN = ["Fictional gizmo wiring", "Chapter 4", "Article 482"];
const ctx = (drill: DrillRecord, picks: readonly string[]) => ({ drill, method: "toc" as const, names, picks });
const model = (drill: DrillRecord, picks: readonly string[]) => gradePicks(drill, "toc", picks);

/** Lets the sweep finish: 150 ms for each tick, with room to spare. */
const finish = (r: ReturnType<typeof renderResult>) => r.advance(150 * 12);

const items = () => [...document.querySelectorAll<HTMLElement>("ol > li.tr-step")];
const follows = (a: Element, b: Element) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

describe("MU-D1: the banner", () => {
  it("shows the exact title and sentence for a lit result", () => {
    renderResult(model(articleWithPartsDrill, GOOD), { context: ctx(articleWithPartsDrill, GOOD) });
    expect(screen.getByText("Energized")).toBeInTheDocument();
    expect(screen.getByText("Correct. Every step closed, so the answer lit.")).toBeInTheDocument();
  });

  it("shows the exact title and sentence for a broken result, with the position and label of the fault", () => {
    renderResult(model(articleWithPartsDrill, BROKEN), { context: ctx(articleWithPartsDrill, BROKEN) });
    expect(screen.getByText("Open circuit")).toBeInTheDocument();
    expect(screen.getByText("Incorrect. The path broke at step 3, the Article.")).toBeInTheDocument();
    expect(screen.queryByText("Energized")).toBeNull();
  });

  it("puts the fault at the first contact when nothing was picked", () => {
    renderResult(model(articleWithPartsDrill, []), { context: ctx(articleWithPartsDrill, []) });
    expect(screen.getByText("Incorrect. The path broke at step 1, the Keyword.")).toBeInTheDocument();
  });
});

describe("MU-D1: the parts, in the founder order", () => {
  it("lists banner, times, rung, fix line, the 2023 messages, the answer, the link, and the buttons in that order", () => {
    const picks = ["Fictional doohickey", "Chapter 5", "Article 541", "541.5"];
    const r = renderResult(model(movedArticleDrill, picks), {
      context: ctx(movedArticleDrill, picks),
      outcome: { best: 65, isNewBest: false },
      storageUnavailable: true,
    });
    finish(r);
    const banner = screen.getByText("Open circuit");
    const elapsed = screen.getByText(/^Time: /);
    const rungEl = document.querySelector(".tr-rung")!;
    const fix = screen.getByText(/^Fix step 2/);
    const moved = screen.getByText(PROSE.movedArticle);
    const answer = screen.getByText(FIXED.answerLabel, { selector: "dt" });
    const link = screen.getByRole("link", { name: FIXED.sentinelLinkText });
    const tryAgain = screen.getByRole("button", { name: FIXED.tryAgainButton });
    const order = [banner, elapsed, rungEl, fix, moved, answer, link, tryAgain];
    for (let i = 0; i + 1 < order.length; i += 1) expect(follows(order[i]!, order[i + 1]!)).toBe(true);
    expect(screen.getByText(PROSE.verdictsAgainst2023)).toBeInTheDocument();
    expect(screen.getByText(movedArticleDrill.def.editionNote!)).toBeInTheDocument();
    expect(follows(screen.getByText(PROSE.storageNote), rungEl)).toBe(true);
  });

  it("keeps the elapsed, best, new-best, storage, and time-ran-out lines", () => {
    const m = { ...model(articleWithPartsDrill, GOOD), timeUp: false, elapsedSeconds: 65 };
    renderResult(m, { context: ctx(articleWithPartsDrill, GOOD), outcome: { best: 65, isNewBest: true }, storageUnavailable: true });
    expect(screen.getByText("Time: 1:05")).toBeInTheDocument();
    expect(screen.getByText("Best: 1:05")).toBeInTheDocument();
    expect(screen.getByText(PROSE.newBest)).toBeInTheDocument();
    expect(screen.getByText(PROSE.storageNote)).toBeInTheDocument();
    renderResult({ ...model(articleWithPartsDrill, []), timeUp: true, elapsedSeconds: 120 });
    expect(screen.getByText(PROSE.timeRanOut)).toBeInTheDocument();
  });
});

describe("MU-D1: contacts, light, and meter", () => {
  it("shows each contact with its label, pick, and state word, in that order, and its own shape", () => {
    const r = renderResult(model(articleWithPartsDrill, BROKEN), { context: ctx(articleWithPartsDrill, BROKEN) });
    finish(r);
    const li = items();
    expect(li.map((x) => x.firstElementChild!.textContent)).toEqual(["Keyword", "Chapter", "Article", "Part", "Section"]);
    expect(li.map((x) => x.dataset.state)).toEqual(["closed", "closed", "fault", "unpowered", "unpowered"]);
    expect(li.map((x) => x.querySelector(".tr-contact")!.getAttribute("data-shape"))).toEqual([
      "closed",
      "closed",
      "fault",
      "unpowered",
      "unpowered",
    ]);
    expect(li.map((x) => x.querySelector(".tr-badge")!.textContent)).toEqual([
      FIXED.contactClosed,
      FIXED.contactClosed,
      FIXED.contactFault,
      FIXED.contactNoPower,
      FIXED.contactNoPower,
    ]);
    // The pick is the second element child; a contact with no pick shows the no-pick text.
    expect(li[2]!.children[1]!.textContent).toBe("Article 482");
    expect(li[3]!.children[1]!.textContent).toBe(FIXED.noPickText);
    expect(li.map((x) => x.dataset.n)).toEqual(["1", "2", "3", "4", "5"]);
  });

  it("shows the lit light and the 120 V meter after the last tick", () => {
    const r = renderResult(model(articleWithPartsDrill, GOOD), { context: ctx(articleWithPartsDrill, GOOD) });
    finish(r);
    expect(document.querySelector(".tr-light")!.getAttribute("data-lit")).toBe("true");
    expect(screen.queryByText(FIXED.lightUnlitWord)).toBeNull();
    expect(document.querySelector(".tr-meter")!.textContent).toBe("120 V Energized");
    expect(screen.getByText(FIXED.lightLabel, { selector: ".tr-light-label" })).toBeInTheDocument();
    expect(items().every((x) => x.dataset.state === "closed")).toBe(true);
  });

  it("shows the unlit light with Not reached and the 0 V meter with the open step after the last tick", () => {
    const r = renderResult(model(articleWithPartsDrill, BROKEN), { context: ctx(articleWithPartsDrill, BROKEN) });
    finish(r);
    expect(document.querySelector(".tr-light")!.getAttribute("data-lit")).toBe("false");
    expect(screen.getByText("Not reached")).toBeInTheDocument();
    expect(document.querySelector(".tr-meter")!.textContent).toBe("0 V Open at step 3");
  });

  it("shows no per-step verdict word", () => {
    const r = renderResult(model(articleWithPartsDrill, BROKEN), { context: ctx(articleWithPartsDrill, BROKEN) });
    finish(r);
    for (const li of items()) {
      for (const word of [FIXED.verdictCorrect, FIXED.verdictIncorrect, FIXED.verdictNotAnswered]) {
        expect(li.textContent ?? "").not.toContain(word);
      }
    }
  });

  it("puts each fork sentence inside its contact", () => {
    const r = renderResult(model(articleWithPartsDrill, BROKEN), { context: ctx(articleWithPartsDrill, BROKEN) });
    finish(r);
    const li = items();
    expect(within(li[1]!).getByText(articleWithPartsDrill.chapterForkSentence!)).toBeInTheDocument();
    expect(within(li[2]!).getByText(articleWithPartsDrill.articleForkSentence!)).toBeInTheDocument();
  });

  it("keeps the row line last in the list, as an item that is not a contact", () => {
    const picks = ["Fictional sprocket sizes", "Chapter 9", "Table 99"];
    const r = renderResult(model(chapter9TableDrill, picks), { context: ctx(chapter9TableDrill, picks) });
    finish(r);
    const all = [...document.querySelectorAll("ol > li")];
    const last = all.at(-1)!;
    expect(last.classList.contains("tr-note")).toBe(true);
    expect(last.hasAttribute("data-n")).toBe(false);
    expect(last.textContent).toContain(FIXED.rowLineLabel);
    expect(last.textContent).toContain(chapter9TableDrill.tableWalk!.value);
    expect(items()).toHaveLength(3);
  });
});

describe("MU-D1: the fix line", () => {
  it("shows the label, the right pick, and the why sentence for a fault with one correct option", () => {
    const r = renderResult(model(guidedAllWhyPartsDrill, BROKEN), { context: ctx(guidedAllWhyPartsDrill, BROKEN) });
    finish(r);
    expect(screen.getByText("Fix step 3 \u00B7 Article")).toBeInTheDocument();
    const line = screen.getByText(/^Right pick:/);
    expect(line.textContent).toBe(
      "Right pick: Article 481. Made-up reason: this fictional article is titled for gizmo wiring.",
    );
    expect(line.querySelector("span")!.textContent).toBe("Article 481.");
    expect(line.firstElementChild!.attributes.length).toBe(0);
  });

  it("shows no why when the option has none, and no fix line when the light is lit", () => {
    const a = renderResult(model(articleWithPartsDrill, BROKEN), { context: ctx(articleWithPartsDrill, BROKEN) });
    finish(a);
    expect(screen.getByText(/^Right pick:/).textContent).toBe("Right pick: Article 481.");
    a.unmount();
    renderResult(model(articleWithPartsDrill, GOOD), { context: ctx(articleWithPartsDrill, GOOD) });
    expect(screen.queryByText(/^Fix step/)).toBeNull();
    expect(screen.queryByText(/Right pick/)).toBeNull();
  });

  it("shows no fix line and no right pick without drill data, or when the right option cannot be determined", () => {
    renderResult(model(articleWithPartsDrill, BROKEN));
    expect(screen.queryByText(/^Fix step/)).toBeNull();
    expect(screen.queryByText(/Right pick/)).toBeNull();
    expect(screen.getByText("Open circuit")).toBeInTheDocument();
  });

  it("shows the fix line only on the result, with the fix words nowhere else on the page", () => {
    renderResult(model(articleWithPartsDrill, BROKEN), { context: ctx(articleWithPartsDrill, BROKEN) });
    expect(screen.getAllByText(/^Fix step/)).toHaveLength(1);
  });
});
