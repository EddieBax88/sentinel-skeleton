import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import fc from "fast-check";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  articleNoPartsDrill,
  articleWithPartsDrill,
  movedArticleDrill,
} from "../../test/fixtures/fixtureDrills";
import { FIXED, PROSE } from "../copy/strings";
import { createBestTimesStore } from "../logic/bestTimes";
import { DRILL_LIBRARY } from "../data/drillLibrary";
import { filterDrills } from "../logic/filterDrills";
import { searchDrills, searchWords } from "../logic/searchDrills";
import { DrillPicker, TRY_DRILL_ID } from "./DrillPicker";
import { BestTimesContext } from "./providers";

afterEach(cleanup);

const drills = [articleWithPartsDrill, articleNoPartsDrill, movedArticleDrill];
const entries = filterDrills(drills, "test");

function renderPicker(onOpen = vi.fn(), onWatch?: () => void) {
  const store = createBestTimesStore({ getItem: () => null, setItem: () => {} });
  render(
    <BestTimesContext.Provider value={store}>
      <DrillPicker entries={entries} buildMode="test" onOpen={onOpen} {...(onWatch ? { onWatch } : {})} />
    </BestTimesContext.Provider>,
  );
  return { onOpen };
}

const box = () => screen.getByRole("searchbox", { name: FIXED.drillSearch });
const shownLabels = () => screen.queryAllByRole("listitem").map((li) => li.querySelector(".mch-card-label")?.textContent);

describe("drill search: the founder lines", () => {
  it("uses the exact words for the placeholder and the accessible name", () => {
    expect(FIXED.drillSearch).toBe("Search a code topic or question...");
    expect(PROSE.noDrillMatch).toBe("No drill matches. Try another word.");
    renderPicker();
    expect(box()).toHaveAttribute("placeholder", "Search a code topic or question...");
    expect(box()).toHaveAccessibleName("Search a code topic or question...");
    expect(box()).toHaveAttribute("type", "search");
  });

  it("sits under the heading, before the list", () => {
    renderPicker();
    const heading = screen.getByRole("heading", { name: FIXED.pickerHeading });
    expect(heading.nextElementSibling).toBe(box());
    expect(box().nextElementSibling?.tagName).toBe("UL");
  });
});

describe("drill search: what shows", () => {
  it("shows every drill in today's order when the box is empty or only spaces", async () => {
    const user = userEvent.setup();
    renderPicker();
    const all = drills.map((d) => d.def.label);
    expect(shownLabels()).toEqual(all);
    await user.type(box(), "   ");
    expect(shownLabels()).toEqual(all);
  });

  it("matches on label, question, or citation, in any letter case, with every word needed", async () => {
    const user = userEvent.setup();
    renderPicker();
    const target = articleNoPartsDrill;
    await user.type(box(), target.def.label.toUpperCase());
    expect(shownLabels()).toContain(target.def.label);
    await user.clear(box());
    const word = target.citation.split(/\s+/)[0]!.toLowerCase();
    await user.type(box(), `  ${word}  `);
    expect(shownLabels()).toContain(target.def.label);
    await user.clear(box());
    await user.type(box(), `${word} qqqqzzzz`);
    expect(shownLabels()).toEqual([]);
  });

  it("replaces the list with the founder line, as a status, when nothing matches", async () => {
    const user = userEvent.setup();
    renderPicker();
    await user.type(box(), "qqqqzzzz");
    expect(screen.getByRole("status")).toHaveTextContent(PROSE.noDrillMatch);
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    await user.clear(box());
    expect(screen.queryByRole("status")).toBeNull();
    expect(shownLabels()).toHaveLength(drills.length);
  });

  it("keeps exactly two buttons on each row, Guided then Timed, with their names", async () => {
    const user = userEvent.setup();
    renderPicker();
    await user.type(box(), articleWithPartsDrill.def.label);
    for (const li of screen.getAllByRole("listitem")) {
      const label = li.querySelector(".mch-card-label")!.textContent!;
      const buttons = within(li).getAllByRole("button");
      expect(buttons).toHaveLength(2);
      expect(buttons[0]).toHaveAccessibleName(`${FIXED.modeGuided} ${label}`);
      expect(buttons[1]).toHaveAccessibleName(`${FIXED.modeTimed} ${label}`);
    }
  });

  it("keeps the Try and Watch buttons on the whole list whatever is typed, and saves nothing", async () => {
    const user = userEvent.setup();
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    const tryDrill = { ...articleWithPartsDrill, def: { ...articleWithPartsDrill.def, id: TRY_DRILL_ID } };
    const store = createBestTimesStore({ getItem: () => null, setItem: () => {} });
    const onOpen = vi.fn();
    const onWatch = vi.fn();
    render(
      <BestTimesContext.Provider value={store}>
        <DrillPicker entries={filterDrills([tryDrill, articleNoPartsDrill], "test")} buildMode="test" onOpen={onOpen} onWatch={onWatch} />
      </BestTimesContext.Provider>,
    );
    await user.type(box(), "qqqqzzzz");
    expect(screen.getByRole("status")).toHaveTextContent(PROSE.noDrillMatch);
    await user.click(screen.getByRole("button", { name: FIXED.tryGuidedButton }));
    expect(onOpen).toHaveBeenCalledWith(TRY_DRILL_ID, "guided");
    await user.click(screen.getByRole("button", { name: FIXED.watchGhostButton }));
    expect(onWatch).toHaveBeenCalledTimes(1);
    expect(setItem).not.toHaveBeenCalled();
    setItem.mockRestore();
  });
});

describe("drill search: the rule, for any typed text", () => {
  it("shows a subset of the shipped drills in the same order", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 40 }), (typed) => {
        const shown = searchDrills(entries, typed);
        const positions = shown.map((e) => entries.indexOf(e));
        expect(positions.every((p) => p >= 0)).toBe(true);
        expect([...positions].sort((a, b) => a - b)).toEqual(positions);
      }),
      { numRuns: 200 },
    );
  });

  it("shows all of them for empty text, and ignores case and extra spaces", () => {
    fc.assert(
      fc.property(fc.constantFrom("", " ", "   ", "\t "), (typed) => {
        expect(searchDrills(entries, typed)).toEqual(entries);
      }),
      { numRuns: 100 },
    );
    const label = entries[0]!.drill.def.label;
    expect(searchDrills(entries, `  ${label.toUpperCase()}  `)).toContain(entries[0]);
    expect(searchWords("  Ab  cD ")).toEqual(["ab", "cd"]);
  });

  it("a drill matches when every typed word is in its label, question, or citation", () => {
    fc.assert(
      fc.property(fc.nat(entries.length - 1), fc.array(fc.nat(30), { maxLength: 3 }), (i, picks) => {
        const { drill } = entries[i]!;
        const text = `${drill.def.label} ${drill.question} ${drill.citation}`;
        const words = text.split(/\s+/).filter(Boolean);
        const typed = picks.map((n) => words[n % words.length]).join(" ");
        expect(searchDrills(entries, typed)).toContain(entries[i]);
      }),
      { numRuns: 100 },
    );
  });
});

// Master polish, Commit 4 (Dec 2, 2026), item D1: a drill's id words are searchable too.
describe("drill search: the words of a drill's id", () => {
  const shipped = filterDrills(DRILL_LIBRARY, "test");

  it("finds the box fill drill when box fill is typed, and only that drill", () => {
    const found = searchDrills(shipped, "box fill");
    expect(found.map((e) => e.drill.def.id)).toEqual(["box-fill-4-square"]);
    expect(searchDrills(shipped, "BOX   Fill").map((e) => e.drill.def.id)).toEqual(["box-fill-4-square"]);
  });

  it("splits the id on hyphens and still needs every typed word", () => {
    expect(searchDrills(shipped, "box fill 4 square").map((e) => e.drill.def.id)).toEqual(["box-fill-4-square"]);
    expect(searchDrills(shipped, "box zzzz")).toEqual([]);
  });

  it("shows that drill in the picker when box fill is typed", async () => {
    const store = createBestTimesStore({ getItem: () => null, setItem: () => {} });
    render(
      <BestTimesContext.Provider value={store}>
        <DrillPicker entries={shipped} buildMode="test" onOpen={vi.fn()} />
      </BestTimesContext.Provider>,
    );
    await userEvent.type(box(), "box fill");
    expect(shownLabels().filter((label) => label !== undefined)).toEqual([
      shipped.find((e) => e.drill.def.id === "box-fill-4-square")!.drill.def.label,
    ]);
  });

  it("keeps the rule that any typed words found in the label, question, or citation still match", () => {
    fc.assert(
      fc.property(fc.nat(shipped.length - 1), fc.array(fc.nat(30), { maxLength: 3 }), (i, picks) => {
        const { drill } = shipped[i]!;
        const text = `${drill.def.label} ${drill.question} ${drill.citation} ${drill.def.id.split("-").join(" ")}`;
        const words = text.split(/\s+/).filter(Boolean);
        const typed = picks.map((n) => words[n % words.length]).join(" ");
        expect(searchDrills(shipped, typed)).toContain(shipped[i]);
      }),
      { numRuns: 100 },
    );
  });
});
