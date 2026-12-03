// Spanish Book Terms component tests: D1, D3, D4, D5, D6, D7, D8, D10, D11, D12, D13 (second
// half), D14, D17, D18. Fictional drills and placeholder fixture packs only. The shipped pack is
// never changed here, and no wording or label is typed into an assertion: expected values come from
// the fixture packs. This file does not import the reading-level measure.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { TermPack } from "@sentinel/skeleton-core";
import { articleWithPartsDrill } from "../../test/fixtures/fixtureDrills";
import {
  FIXTURE_EDITION_LABEL,
  FIXTURE_LANGUAGE,
  PARTS_DRILL_TERMS,
  checkedPackFor,
  fixtureWording,
  makePack,
  mixedPack,
} from "../../test/fixtures/spanishPacks";
import { contrastRatio } from "../../test/support/contrast";
import { createFakeClock } from "../../test/support/fakeClock";
import { APP_ROOT, read } from "../../test/support/files";
import { AppView } from "../App";
import { termPackEs2023 } from "../data/termPack.es2023";
import { ANNOUNCE, FIXED, PROSE } from "../copy/strings";
import { bestKey, createBestTimesStore } from "../logic/bestTimes";
import { buildNamesIndex } from "../logic/displayName";
import { filterDrills } from "../logic/filterDrills";
import { SPANISH_CHOICE_KEY } from "../logic/spanishTerms";
import { treeFor, viewFlow } from "../logic/stepEngine";
import { BestTimesContext, ClockContext, NamesContext } from "./providers";
import { SpanishTermsProvider } from "./SpanishTerms";

// Call through to the real Core lookup. Only the D13 render test makes it throw, and it restores it.
vi.mock("@sentinel/skeleton-core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@sentinel/skeleton-core")>();
  return { ...actual, lookupTerm: vi.fn(actual.lookupTerm) };
});
import { lookupTerm } from "@sentinel/skeleton-core";

const drill = articleWithPartsDrill;
const label = drill.def.label;
const entries = filterDrills([drill], "test");
const names = buildNamesIndex({
  y2023: { edition: 2023, entries: [] },
  y2026: { edition: 2026, entries: [] },
});
const TERMS: readonly string[] = Object.values(PARTS_DRILL_TERMS);
const GROUPS = ["Keyword", "Chapter", "Article", "Part", "Section"] as const;

type User = ReturnType<typeof userEvent.setup>;

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map<string, string>(Object.entries(initial));
  const getItem = vi.fn((key: string) => data.get(key) ?? null);
  const setItem = vi.fn((key: string, value: string) => void data.set(key, value));
  return { getItem, setItem, data };
}

type AppOptions = {
  list?: typeof entries;
  pack?: TermPack;
  /** Start with the saved choice on. */
  on?: boolean;
  /** Mount no provider at all (the context default). */
  provider?: boolean;
  /** Give the provider no storage prop, so it uses the browser storage. */
  browserStorage?: boolean;
  choice?: ReturnType<typeof memoryStorage>;
  best?: ReturnType<typeof memoryStorage>;
};

function renderApp(options: AppOptions = {}) {
  const clock = createFakeClock(0);
  const user = userEvent.setup();
  const choice =
    options.choice ?? memoryStorage(options.on ? { [SPANISH_CHOICE_KEY]: "true" } : {});
  const best = options.best ?? memoryStorage();
  const seen: string[] = [];
  const pack = options.pack;
  const lookup = pack
    ? (text: string) => {
        seen.push(text);
        return lookupTerm(pack, text);
      }
    : undefined;
  const app = <AppView entries={options.list ?? entries} buildMode="test" />;
  const view = render(
    <ClockContext.Provider value={clock}>
      <BestTimesContext.Provider value={createBestTimesStore(best)}>
        <NamesContext.Provider value={names}>
          {options.provider === false ? (
            app
          ) : (
            <SpanishTermsProvider
              storage={options.browserStorage ? undefined : choice}
              lookup={lookup}
              language={pack?.language}
            >
              {app}
            </SpanishTermsProvider>
          )}
        </NamesContext.Provider>
      </BestTimesContext.Provider>
    </ClockContext.Provider>,
  );
  return { ...view, user, clock, choice, best, seen };
}

type App = ReturnType<typeof renderApp>;

const openTimed = (user: User) =>
  user.click(screen.getByRole("button", { name: new RegExp(`${FIXED.modeTimed}.*${label}`) }));
const openGuided = (user: User) =>
  user.click(screen.getByRole("button", { name: new RegExp(`^${FIXED.modeGuided}\\b.*${label}`) }));

/** Picks an option by its English text. Tolerates wording and a label after the English text. */
async function pick(user: User, group: string, name: string) {
  const g = screen.getAllByRole("group", { name: group }).at(-1)!;
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  await user.click(within(g).getByRole("button", { name: new RegExp(`^\\s*${esc}(\\s|$)`) }));
}

async function walk(user: User) {
  for (let i = 0; i < GROUPS.length; i += 1) await pick(user, GROUPS[i]!, TERMS[i]!);
}

type Stage = "picker" | "timed-drill" | "timed-result" | "guided-drill" | "guided-end";

/** Walks picker, Timed drill, Timed result, Guided drill, and Guided end, calling `onStage` at each. */
async function runJourney(
  options: AppOptions,
  onStage: (stage: Stage, app: App) => void | Promise<void>,
): Promise<App> {
  const app = renderApp(options);
  const { user } = app;
  await onStage("picker", app);
  await openTimed(user);
  await walk(user);
  await onStage("timed-drill", app);
  await user.click(screen.getByRole("button", { name: FIXED.checkButton }));
  await onStage("timed-result", app);
  await user.click(screen.getByRole("button", { name: FIXED.backButton }));
  await openGuided(user);
  await walk(user);
  await onStage("guided-drill", app);
  await user.click(screen.getByRole("button", { name: FIXED.showFullPathButton }));
  await onStage("guided-end", app);
  app.unmount();
  return app;
}

const polite = () => document.querySelector<HTMLElement>('[aria-live="polite"]')!;
// Body only: the page element keeps its own lang, which is not a wording element.
const wordingEls = () => [...document.body.querySelectorAll<HTMLElement>("[lang]")];
const checkbox = () => screen.getByRole("checkbox", { name: FIXED.spanishBookTerms });
const pickerSection = () => screen.getByRole("region", { name: FIXED.pickerHeading });

/** The element holding a pick's English text, in a Timed option, a Guided pick, or a result row. */
function textHosts(stage: Stage): HTMLElement[] {
  if (stage === "timed-drill") {
    return [...document.querySelectorAll<HTMLElement>('button[aria-pressed="true"] > span:last-child')];
  }
  if (stage === "timed-result") {
    return [...document.querySelectorAll<HTMLElement>("ol > li > span:nth-child(2)")];
  }
  if (stage === "guided-end") {
    return [...document.querySelectorAll<HTMLElement>("ol:not([data-rung]) > li > span:nth-child(2)")];
  }
  return [...document.querySelectorAll<HTMLElement>('[role="group"] > p > span:nth-child(2)')];
}

/** Checks one text host for the English text, the wording, the label, and the language tag. */
function expectParts(host: HTMLElement, term: string, index: number, pack?: TermPack) {
  const wording = host.querySelector<HTMLElement>("[lang]");
  expect(wording, term).not.toBeNull();
  expect(wording!.getAttribute("lang")).toBe(pack?.language ?? FIXTURE_LANGUAGE);
  expect(wording!.textContent).toBe(fixtureWording(index));
  const labelEl = wording!.nextElementSibling as HTMLElement | null;
  expect(labelEl).not.toBeNull();
  expect(labelEl!.textContent).toBe(pack?.editionLabel ?? FIXTURE_EDITION_LABEL);
  expect(host.textContent).toBe(
    `${term} ${fixtureWording(index)} ${pack?.editionLabel ?? FIXTURE_EDITION_LABEL}`,
  );
}

function expectNoTraces(allowControl: boolean) {
  expect(wordingEls()).toHaveLength(0);
  const text = document.body.textContent ?? "";
  expect(text).not.toContain(FIXTURE_EDITION_LABEL);
  for (let i = 0; i < TERMS.length; i += 1) expect(text).not.toContain(fixtureWording(i));
  if (!allowControl) {
    expect(screen.queryAllByText(FIXED.spanishBookTerms)).toHaveLength(0);
    expect(screen.queryByText(PROSE.spanishWordingNote)).toBeNull();
  }
}

const keywordOptionTexts = (): string[] =>
  viewFlow(treeFor(drill, "toc"), [], names).steps[0]!.clicks[0]!.options.map((o) => o.text);

describe("D1: the off state renders as before this spec", () => {
  it("shows nothing of the feature on any screen, with a fully checked fixture pack", async () => {
    const pack = checkedPackFor(TERMS);
    await runJourney({ pack, on: false }, (stage) => {
      expectNoTraces(stage === "picker");
      if (stage === "picker") {
        // Apart from the control and its three lines, the picker section is what it was.
        const threeLines: string[] = [PROSE.spanishWordingNote, PROSE.spanishEditionNote, PROSE.spanishScopeNote];
        const rest = [...pickerSection().children].filter(
          (c) => c.tagName !== "LABEL" && !threeLines.includes(c.textContent ?? ""),
        );
        expect(rest.map((c) => c.tagName)).toEqual(["DIV", "P", "H2", "INPUT", "UL"]);
        const copy = rest[0]!.querySelector(".mch-hero-copy")!;
        expect(copy.children[0]!.textContent).toBe(PROSE.pickerBenefit);
        expect(copy.children[1]!.textContent).toBe(PROSE.pickerNecNote);
      }
      if (stage === "timed-drill") {
        // View-model oracle: the keyword options are exactly what the step engine returns.
        const group = screen.getByRole("group", { name: "Keyword" });
        const texts = within(group)
          .getAllByRole("button")
          .map((b) => b.lastElementChild!.textContent);
        expect(texts).toEqual(keywordOptionTexts());
      }
      if (stage === "timed-result" || stage === "guided-end") {
        expect(textHosts(stage).map((s) => s.textContent)).toEqual(TERMS);
      }
      if (stage === "guided-drill") {
        expect(textHosts(stage).map((s) => s.textContent)).toEqual(TERMS);
      }
    });
  });

  it("renders the same with no provider mounted at all", async () => {
    const pack = checkedPackFor(TERMS);
    await runJourney({ pack, provider: false }, (stage) => {
      expectNoTraces(stage === "picker");
    });
  });
});

describe("D3: checked wording, label, and language tag render on matching texts", () => {
  it("renders on Timed options and on the Timed result rows", async () => {
    const pack = checkedPackFor(TERMS);
    const app = renderApp({ pack, on: true });
    const { user } = app;
    await openTimed(user);
    const keywordGroup = screen.getByRole("group", { name: "Keyword" });
    const matching = within(keywordGroup)
      .getAllByRole("button")
      .filter((b) => b.querySelector("[lang]"));
    expect(matching).toHaveLength(1);
    expectParts(matching[0]!.lastElementChild as HTMLElement, TERMS[0]!, 0);
    await walk(user);
    // One wording element for each matching option: five picks, no other option matches.
    expect(wordingEls()).toHaveLength(TERMS.length * 2);
    const hosts = textHosts("timed-drill");
    TERMS.forEach((term, i) => expectParts(hosts[i]!, term, i));
    await user.click(screen.getByRole("button", { name: FIXED.checkButton }));
    const rows = textHosts("timed-result");
    expect(rows).toHaveLength(TERMS.length);
    TERMS.forEach((term, i) => expectParts(rows[i]!, term, i));
  });

  it("renders on Guided options, on the accepted picks, and on the Guided end rows", async () => {
    const pack = checkedPackFor(TERMS);
    const app = renderApp({ pack, on: true });
    const { user } = app;
    await openGuided(user);
    const keywordGroup = screen.getByRole("group", { name: "Keyword" });
    const matching = within(keywordGroup)
      .getAllByRole("button")
      .filter((b) => b.querySelector("[lang]"));
    expect(matching).toHaveLength(1);
    expectParts(matching[0]!.firstElementChild as HTMLElement, TERMS[0]!, 0);
    await walk(user);
    expect(wordingEls()).toHaveLength(TERMS.length * 2);
    const picks = textHosts("guided-drill");
    TERMS.forEach((term, i) => expectParts(picks[i]!, term, i));
    await user.click(screen.getByRole("button", { name: FIXED.showFullPathButton }));
    const rows = textHosts("guided-end");
    expect(rows).toHaveLength(TERMS.length);
    TERMS.forEach((term, i) => expectParts(rows[i]!, term, i));
  });

  it("looks up the whole displayed text, never a piece of it and never other text (4.4, 4.5)", async () => {
    const pack = checkedPackFor(TERMS);
    const app = await runJourney({ pack, on: true }, () => {});
    expect(app.seen.length).toBeGreaterThan(0);
    for (const term of TERMS) expect(app.seen).toContain(term);
    const notLooked = new Set<string>([
      ...(Object.values(FIXED).filter((v) => typeof v === "string") as string[]),
      ...Object.values(PROSE),
      drill.question,
      drill.answer,
      drill.citation,
      drill.def.hint,
      drill.def.label,
    ]);
    for (const text of app.seen) expect(notLooked.has(text), text).toBe(false);
  });
});

describe("D4: terms with no checked wording render the English alone", () => {
  it("covers a missing, an unchecked, a hold, and a not_in_book entry", async () => {
    const [keyword, chapter, article, part, section] = TERMS as [string, string, string, string, string];
    // keyword checked; chapter unchecked; article hold; part not_in_book; section missing.
    const pack = mixedPack({ checked: keyword, unchecked: chapter, hold: article, notInBook: part });
    const { user } = renderApp({ pack, on: true });
    await openTimed(user);
    await walk(user);
    const hosts = textHosts("timed-drill");
    expectParts(hosts[0]!, keyword, 0);
    for (const [i, term] of [chapter, article, part, section].entries()) {
      const host = hosts[i + 1]!;
      expect(host.outerHTML).toBe(`<span>${term}</span>`);
      expect(host.childNodes).toHaveLength(1);
      expect(host.querySelector("[lang]")).toBeNull();
    }
    await user.click(screen.getByRole("button", { name: FIXED.checkButton }));
    const rows = textHosts("timed-result");
    for (const [i, term] of [chapter, article, part, section].entries()) {
      expect(rows[i + 1]!.outerHTML).toBe(`<span>${term}</span>`);
    }
    expect(wordingEls()).toHaveLength(1);
  });

  it("shows no placeholder, no error, no warning, and no empty-state message", async () => {
    const pack = makePack([]);
    await runJourney({ pack, on: true }, (stage) => {
      expect(wordingEls()).toHaveLength(0);
      expect(screen.queryByRole("alert")).toBeNull();
      expect(document.body.textContent).not.toContain(FIXTURE_EDITION_LABEL);
      if (stage !== "picker") expect(screen.queryByText(PROSE.drillUnavailable)).toBeNull();
    });
  });
});

describe("D5: the saved choice", () => {
  it("survives a remount with the same storage", async () => {
    const choice = memoryStorage();
    const first = renderApp({ choice });
    expect(checkbox()).not.toBeChecked();
    await first.user.click(checkbox());
    expect(checkbox()).toBeChecked();
    expect(choice.data.get(SPANISH_CHOICE_KEY)).toBe("true");
    first.unmount();
    renderApp({ choice });
    expect(checkbox()).toBeChecked();
  });

  it.each(["True", "1", "yes", "", "null", " true", '"true"', "{}"])(
    "is off for the saved value %j and the control still works",
    async (value) => {
      const choice = memoryStorage({ [SPANISH_CHOICE_KEY]: value });
      const { user } = renderApp({ choice });
      expect(checkbox()).not.toBeChecked();
      await user.click(checkbox());
      expect(checkbox()).toBeChecked();
      expect(choice.data.get(SPANISH_CHOICE_KEY)).toBe("true");
    },
  );

  it("is off when storage throws on read and write, and the control still works", async () => {
    const throwing = {
      getItem: vi.fn(() => {
        throw new Error("blocked");
      }),
      setItem: vi.fn(() => {
        throw new Error("blocked");
      }),
      data: new Map<string, string>(),
    };
    const { user } = renderApp({ choice: throwing });
    expect(checkbox()).not.toBeChecked();
    await user.click(checkbox());
    expect(checkbox()).toBeChecked();
    await user.click(checkbox());
    expect(checkbox()).not.toBeChecked();
  });

  it("is off when the browser storage is not available, and the control still works", async () => {
    const spy = vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new Error("denied");
    });
    try {
      const { user } = renderApp({ browserStorage: true });
      expect(checkbox()).not.toBeChecked();
      await user.click(checkbox());
      expect(checkbox()).toBeChecked();
    } finally {
      spy.mockRestore();
    }
  });
});

describe("D6: storage is read at start and written only when the control changes", () => {
  it("writes nothing at start or on a screen change, and one write for the control", async () => {
    const choice = memoryStorage();
    const best = memoryStorage();
    const pack = checkedPackFor(TERMS);
    const { user } = renderApp({ choice, best, pack });
    const reads = () => choice.getItem.mock.calls.filter(([k]) => k === SPANISH_CHOICE_KEY).length;
    expect(choice.setItem).not.toHaveBeenCalled();
    expect(reads()).toBe(1);

    await user.click(checkbox());
    expect(choice.setItem.mock.calls).toEqual([[SPANISH_CHOICE_KEY, "true"]]);

    // Timed to its result, back, Guided to its end, back: no more reads and no more writes.
    await openTimed(user);
    await walk(user);
    await user.click(screen.getByRole("button", { name: FIXED.checkButton }));
    await user.click(screen.getByRole("button", { name: FIXED.backButton }));
    await openGuided(user);
    await walk(user);
    await user.click(screen.getByRole("button", { name: FIXED.showFullPathButton }));
    await user.click(screen.getByRole("button", { name: FIXED.backButton }));
    expect(choice.setItem).toHaveBeenCalledTimes(1);
    expect(reads()).toBe(1);

    // The correct Timed attempt wrote a best time, under a best-time key only.
    const bestKeys = best.setItem.mock.calls.map(([k]) => k);
    expect(bestKeys).toEqual([bestKey(drill.def.id, "toc")]);
    expect(bestKeys).not.toContain(SPANISH_CHOICE_KEY);
    for (const [k] of choice.setItem.mock.calls) expect(k.startsWith("mch.best.")).toBe(false);
  });
});

describe("D7: accessibility of the control and the indicator", () => {
  it("has the accessible name and exposes the on or off state", async () => {
    const { user } = renderApp({ pack: checkedPackFor(TERMS) });
    const box = checkbox();
    expect(box).toHaveAccessibleName(FIXED.spanishBookTerms);
    expect(box).not.toBeChecked();
    await user.click(box);
    expect(box).toBeChecked();
  });

  it("works by keyboard: Tab, Shift+Tab, and Space; Enter does not toggle", async () => {
    const { user } = renderApp({ pack: checkedPackFor(TERMS) });
    await user.tab(); // the Sound switch
    await user.tab(); // the theme button (added Dec 2026)
    await user.tab(); // the Creaky Ladder Check link (Commit 6)
    await user.tab();
    const box = checkbox();
    expect(box).toHaveFocus();
    await user.keyboard(" ");
    expect(box).toBeChecked();
    await user.keyboard(" ");
    expect(box).not.toBeChecked();
    await user.keyboard("{Enter}");
    expect(box).not.toBeChecked();
    await user.tab(); // the drill search box (added Dec 2026)
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: new RegExp(`^${FIXED.modeGuided}\\b.*${label}`) }),
    );
    await user.tab({ shift: true });
    await user.tab({ shift: true });
    expect(box).toHaveFocus();
  });

  it("shows focus with the existing outline rule and has a 44 by 44 target with 8px spacing", () => {
    renderApp();
    const css = read(join(APP_ROOT, "src", "styles", "index.css"));
    expect(css).toMatch(/:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--color-primary\)/);
    expect(css).toMatch(/:focus-visible\s*\{[^}]*outline-offset:\s*2px/);
    const labelEl = checkbox().closest("label")!;
    expect(labelEl.className).toContain("min-h-[44px]");
    expect(labelEl.className).toContain("min-w-[44px]");
    expect(pickerSection().className).toContain("gap-2");
  });

  it("keeps one h1 per screen and the page language on en, in both states", async () => {
    document.documentElement.lang = "en";
    for (const on of [false, true]) {
      await runJourney({ pack: checkedPackFor(TERMS), on }, () => {
        expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
        expect(document.documentElement.lang).toBe("en");
        // The only element with a lang attribute is a wording element.
        for (const el of wordingEls()) expect(el.textContent).toMatch(/^placeholder wording \d+$/);
      });
    }
    expect(readFileSync(join(APP_ROOT, "index.html"), "utf8")).toMatch(/<html[^>]*\slang="en"/);
  });

  it("makes the indicator exactly the label, read-only, not focusable, and not a heading", async () => {
    await runJourney({ pack: checkedPackFor(TERMS), on: true }, async (stage) => {
      if (stage === "picker") return;
      const matches = screen.getAllByText(FIXED.spanishBookTerms);
      expect(matches).toHaveLength(1);
      const el = matches[0]!;
      expect(el.tagName).toBe("P");
      expect(el.textContent).toBe(FIXED.spanishBookTerms);
      expect(el.getAttribute("tabindex")).toBeNull();
      expect(el.closest("button, a, input, label")).toBeNull();
      expect(el.children).toHaveLength(0);
    });
  });
});

describe("D8: the copy", () => {
  it("holds the fixed label and the three founder lines, word for word", () => {
    expect(FIXED.spanishBookTerms).toBe("Spanish Book Terms");
    expect(PROSE.spanishWordingNote).toBe(
      "Show the Spanish wording from the code book beside each English term.",
    );
    expect(PROSE.spanishEditionNote).toBe(
      "The Spanish comes from the 2023 Spanish edition. NFPA has no Spanish 2026 edition yet.",
    );
    expect(PROSE.spanishScopeNote).toBe(
      "Only code terms have Spanish. Buttons and instructions stay in English.",
    );
  });

  it("shows the label on the control and the three lines in order, beside the control", () => {
    renderApp();
    const section = pickerSection();
    expect(within(section).getByText(FIXED.spanishBookTerms)).toBe(checkbox().closest("label"));
    const lines = [PROSE.spanishWordingNote, PROSE.spanishEditionNote, PROSE.spanishScopeNote];
    const texts = [...section.querySelectorAll(":scope > p")].map((p) => p.textContent);
    // Position 0 is the number line.
    expect(texts.slice(1, 4)).toEqual(lines);
  });

  it("puts the three lines in PROSE, which the existing reading-level test scans", () => {
    for (const key of ["spanishWordingNote", "spanishEditionNote", "spanishScopeNote"]) {
      expect(Object.keys(PROSE)).toContain(key);
    }
    const levelTest = read(join(APP_ROOT, "test", "content", "readingLevel.test.ts"));
    expect(levelTest).toContain("Object.entries(PROSE)");
  });

  it("never points the reading-level measure at the pack wording or the edition label", () => {
    for (const file of [
      join("test", "content", "readingLevel.test.ts"),
      join("test", "support", "readingLevel.ts"),
      join("test", "support", "readingLevel.test.ts"),
    ]) {
      const text = read(join(APP_ROOT, file));
      expect(text, file).not.toMatch(/termPack|editionLabel|spanishTerms/i);
    }
  });

  it("adds no other copy: the control block is the label and the three lines, and nothing else", () => {
    renderApp({ pack: checkedPackFor(TERMS) });
    const block = [...pickerSection().children].slice(2, 6);
    expect(block.map((c) => c.textContent)).toEqual([
      FIXED.spanishBookTerms,
      PROSE.spanishWordingNote,
      PROSE.spanishEditionNote,
      PROSE.spanishScopeNote,
    ]);
    expect(within(pickerSection()).queryByRole("status")).toBeNull();
    expect(within(pickerSection()).queryByRole("alert")).toBeNull();
  });
});

describe("D10: with the feature on, only the feature's own text is added", () => {
  // React's generated ids (useId) differ between any two renders. They are not content.
  const squash = (html: string): string =>
    html.replace(/_r_[a-z0-9]+_/g, "_r_").replace(/\s+/g, " ").replace(/> /g, ">").replace(/ </g, "<");
  const strip = (html: string): string => {
    const holder = document.createElement("div");
    holder.innerHTML = html;
    for (const w of [...holder.querySelectorAll("[lang]")]) {
      w.nextElementSibling?.remove();
      w.remove();
    }
    for (const p of [...holder.querySelectorAll("p")]) {
      if (p.textContent === FIXED.spanishBookTerms) p.remove();
    }
    return squash(holder.innerHTML);
  };
  const normal = (html: string) => squash(html);

  async function capture(on: boolean) {
    const out = new Map<Stage, { html: string; live: string }>();
    await runJourney({ pack: checkedPackFor(TERMS), on }, (stage, app) => {
      out.set(stage, { html: app.container.innerHTML, live: polite().textContent ?? "" });
    });
    return out;
  }

  it("adds the indicator, the wording, the labels, and the spaces between them, and nothing else", async () => {
    const off = await capture(false);
    const on = await capture(true);
    for (const stage of ["timed-drill", "timed-result", "guided-drill", "guided-end"] as Stage[]) {
      const onHtml = on.get(stage)!.html;
      expect(onHtml, stage).toContain("lang=");
      const got = strip(onHtml);
      const want = normal(off.get(stage)!.html);
      let at = 0;
      while (at < got.length && got[at] === want[at]) at += 1;
      const near = `${stage} differs at ${at}: got ...${got.slice(Math.max(0, at - 60), at + 80)} | want ...${want.slice(Math.max(0, at - 60), at + 80)}`;
      expect(got, near).toBe(want);
    }
  });

  it("leaves the live-region text the same on and off, and free of wording", async () => {
    const off = await capture(false);
    const on = await capture(true);
    for (const stage of off.keys()) {
      expect(on.get(stage)!.live, stage).toBe(off.get(stage)!.live);
      expect(on.get(stage)!.live).not.toContain(FIXTURE_EDITION_LABEL);
    }
    expect(ANNOUNCE.result(true, false, "0:00")).toBe(ANNOUNCE.result(true, false, "0:00"));
  });
});

describe("D11: the control adds no button, list, list item, or heading to the picker", () => {
  it.each([false, true])("keeps the role counts from the fixture (feature on: %s)", (on) => {
    renderApp({ on, pack: checkedPackFor(TERMS) });
    // Two buttons for each drill, plus the theme button in the header (added Dec 2026).
    expect(screen.getAllByRole("button")).toHaveLength(entries.length * 2 + 1);
    expect(screen.getAllByRole("list")).toHaveLength(1);
    expect(screen.getAllByRole("listitem")).toHaveLength(entries.length);
    // The page heading and the list heading. The control adds none.
    expect(screen.getAllByRole("heading")).toHaveLength(2);
    expect(screen.getAllByRole("checkbox")).toHaveLength(1);
    expect(checkbox().closest("ul")).toBeNull();
    expect(checkbox().closest("li")).toBeNull();
  });

  it("keeps zero buttons on the empty picker, with the control still present", () => {
    renderApp({ list: [] });
    // Only the theme button in the header (added Dec 2026).
    expect(screen.queryAllByRole("button")).toHaveLength(1);
    expect(screen.queryAllByRole("list")).toHaveLength(0);
    expect(checkbox()).toBeInTheDocument();
  });
});

describe("D12: one indicator on each of the four screens while on, none while off", () => {
  it.each([
    ["no entry is checked", makePack([])],
    ["every term is checked", checkedPackFor(TERMS)],
  ])("shows it exactly once per screen when %s", async (_name, pack) => {
    await runJourney({ pack, on: true }, (stage) => {
      const found = screen.queryAllByText(FIXED.spanishBookTerms);
      expect(found).toHaveLength(1);
      // On the picker the one match is the control label, not an indicator.
      expect(found[0]!.tagName).toBe(stage === "picker" ? "LABEL" : "P");
    });
  });

  it("shows nothing about the feature on the four screens while off", async () => {
    await runJourney({ pack: checkedPackFor(TERMS), on: false }, (stage) => {
      if (stage === "picker") return;
      expect(screen.queryAllByText(FIXED.spanishBookTerms)).toHaveLength(0);
    });
  });
});

describe("D13 (second half): a lookup that throws still leaves the English on screen", () => {
  it("renders the Timed drill screen with English alone and no feature text but the indicator", async () => {
    const actual = await vi.importActual<typeof import("@sentinel/skeleton-core")>(
      "@sentinel/skeleton-core",
    );
    vi.mocked(lookupTerm).mockImplementation(() => {
      throw new Error("stand-in failure");
    });
    try {
      // The real provider and the default lookup over the shipped pack. No lookup prop.
      const { user } = renderApp({ on: true });
      await openTimed(user);
      expect(screen.queryByText(PROSE.drillUnavailable)).toBeNull();
      const group = screen.getByRole("group", { name: "Keyword" });
      const texts = within(group)
        .getAllByRole("button")
        .map((b) => b.lastElementChild!.textContent);
      expect(texts).toEqual(keywordOptionTexts());
      expect(wordingEls()).toHaveLength(0);
      const body = document.body.textContent ?? "";
      expect(body).not.toContain(termPackEs2023.editionLabel);
      expect(body).not.toContain("placeholder");
      expect(screen.getByText(FIXED.spanishBookTerms)).toBeInTheDocument();
    } finally {
      vi.mocked(lookupTerm).mockImplementation(actual.lookupTerm);
    }
  });
});

describe("D14: wording wraps inside its own text, and uses existing theme tokens", () => {
  it("puts the wording and the label on their own lines and uses only theme tokens", async () => {
    const { user } = renderApp({ pack: checkedPackFor(TERMS), on: true });
    await openTimed(user);
    await walk(user);
    const els = wordingEls();
    expect(els).toHaveLength(TERMS.length * 2);
    for (const wording of els) {
      const labelEl = wording.nextElementSibling as HTMLElement;
      for (const el of [wording, labelEl]) {
        expect(el.tagName).toBe("SPAN");
        expect(el.className.split(/\s+/)).toEqual(expect.arrayContaining(["text-muted"]));
      }
      // The wording sits in the same span that held the English text, inside the option button.
      expect(["BUTTON", "LI"]).toContain(wording.parentElement!.parentElement!.tagName);
    }
    const indicator = screen.getByText(FIXED.spanishBookTerms);
    expect(indicator.className).toBe("text-muted");
  });

  it("uses only the muted token, which the existing contrast test covers on night, panel, and plate", () => {
    const css = read(join(APP_ROOT, "src", "styles", "theme.css"));
    const muted = /--color-muted:\s*([^;]+);/.exec(css)![1]!.trim();
    for (const bg of ["night", "panel", "plate"]) {
      const value = new RegExp(`--color-${bg}:\\s*([^;]+);`).exec(css)![1]!.trim();
      expect(contrastRatio(muted, value)).toBeGreaterThanOrEqual(4.5);
    }
    const contrastTest = read(join(APP_ROOT, "test", "content", "contrast.test.ts"));
    expect(contrastTest).toMatch(/textTokens\s*=\s*\[[^\]]*"muted"/);
  });
});

describe("D17: the control sits above the drill list", () => {
  it("comes after the two existing lines and before the list, and is the first tab stop", async () => {
    const { user } = renderApp();
    const children = [...pickerSection().children];
    // The hero copy, then the number line, then the control and its three lines, the heading, the list.
    const copy = children[0]!.querySelector(".mch-hero-copy")!;
    expect(copy.children[0]!.textContent).toBe(PROSE.pickerBenefit);
    expect(copy.children[1]!.textContent).toBe(PROSE.pickerNecNote);
    expect(children[1]!.textContent).toBe(`${PROSE.heroStat} ${FIXED.heroStatSource}`);
    expect(children[2]!.tagName).toBe("LABEL");
    expect(children[2]!.contains(checkbox())).toBe(true);
    expect(children.slice(3, 6).map((c) => c.textContent)).toEqual([
      PROSE.spanishWordingNote,
      PROSE.spanishEditionNote,
      PROSE.spanishScopeNote,
    ]);
    expect(children[6]!.tagName).toBe("H2");
    // The drill search box (added Dec 2026) sits between the heading and the list.
    expect(children[7]!.tagName).toBe("INPUT");
    expect(children[8]!.tagName).toBe("UL");
    expect(children[8]!.contains(checkbox())).toBe(false);
    const focusable = pickerSection().querySelectorAll(
      "a[href], button, input, select, textarea, [tabindex]:not([tabindex='-1'])",
    );
    expect(focusable[0]).toBe(checkbox());
    await user.tab(); // the Sound switch
    await user.tab(); // the theme button (added Dec 2026)
    await user.tab(); // the Creaky Ladder Check link (Commit 6)
    await user.tab();
    expect(checkbox()).toHaveFocus();
  });

  it("comes before the empty message when there are no drills", () => {
    renderApp({ list: [] });
    const children = [...pickerSection().children];
    expect(children[2]!.tagName).toBe("LABEL");
    expect(children[6]!.textContent).toBe(PROSE.pickerNoDrillsDev);
    expect(children[6]!.getAttribute("role")).toBe("status");
  });
});

describe("D18: the English, the wording, and the label are separated by white space", () => {
  const expected = (term: string, i: number) =>
    `${term} ${fixtureWording(i)} ${FIXTURE_EDITION_LABEL}`;

  function expectStructure(host: HTMLElement, term: string, i: number) {
    const nodes = [...host.childNodes];
    expect(nodes).toHaveLength(5);
    expect([nodes[0]!.nodeType, nodes[0]!.nodeValue]).toEqual([Node.TEXT_NODE, term]);
    expect([nodes[1]!.nodeType, nodes[1]!.nodeValue]).toEqual([Node.TEXT_NODE, " "]);
    expect(nodes[2]!.nodeType).toBe(Node.ELEMENT_NODE);
    expect([nodes[3]!.nodeType, nodes[3]!.nodeValue]).toEqual([Node.TEXT_NODE, " "]);
    expect(nodes[4]!.nodeType).toBe(Node.ELEMENT_NODE);
    // The elements hold exactly the wording and exactly the label. The spaces are outside them.
    expect(nodes[2]!.textContent).toBe(fixtureWording(i));
    expect(nodes[4]!.textContent).toBe(FIXTURE_EDITION_LABEL);
    expect(host.textContent).toBe(expected(term, i));
  }

  it("holds on an option button, with the same order in the accessible name", async () => {
    const { user } = renderApp({ pack: checkedPackFor(TERMS), on: true });
    await openTimed(user);
    const button = screen.getByRole("button", { name: expected(TERMS[0]!, 0) });
    expect(button.textContent).toBe(expected(TERMS[0]!, 0));
    expectStructure(button.lastElementChild as HTMLElement, TERMS[0]!, 0);
  });

  it("holds on a Timed result row", async () => {
    const { user } = renderApp({ pack: checkedPackFor(TERMS), on: true });
    await openTimed(user);
    await walk(user);
    await user.click(screen.getByRole("button", { name: FIXED.checkButton }));
    textHosts("timed-result").forEach((host, i) => expectStructure(host, TERMS[i]!, i));
  });

  it("holds on a Guided accepted pick, with the verdict outside the wording and the label", async () => {
    const { user } = renderApp({ pack: checkedPackFor(TERMS), on: true });
    await openGuided(user);
    await pick(user, "Keyword", TERMS[0]!);
    const host = textHosts("guided-drill")[0]!;
    expectStructure(host, TERMS[0]!, 0);
    const paragraph = host.parentElement!;
    expect(paragraph.textContent).toContain(`${expected(TERMS[0]!, 0)} \u2013 ${FIXED.verdictCorrect}`);
  });

  it("keeps the verdict span on a tried Guided option outside the wording and the label", async () => {
    const { user } = renderApp({ pack: checkedPackFor(TERMS), on: true });
    await openGuided(user);
    await pick(user, "Keyword", TERMS[0]!);
    // A wrong Chapter pick: the tried option shows its text and then the incorrect span.
    const group = screen.getAllByRole("group", { name: "Chapter" }).at(-1)!;
    const wrong = within(group)
      .getAllByRole("button")
      .find((b) => !(b.textContent ?? "").startsWith(TERMS[1]!))!;
    await user.click(wrong);
    const tried = within(screen.getAllByRole("group", { name: "Chapter" }).at(-1)!)
      .getAllByRole("button")
      .find((b) => (b.textContent ?? "").includes(`(${FIXED.verdictIncorrect})`))!;
    expect(tried.children).toHaveLength(2);
    expect(tried.children[1]!.textContent).toBe(`(${FIXED.verdictIncorrect})`);
    expect(tried.children[0]!.querySelector("[lang]")).toBeNull();
  });

  it("adds no white space and no element when there is no wording result", async () => {
    const { user } = renderApp({ pack: makePack([]), on: true });
    await openTimed(user);
    for (const b of within(screen.getByRole("group", { name: "Keyword" })).getAllByRole("button")) {
      const span = b.lastElementChild as HTMLElement;
      expect(span.childNodes).toHaveLength(1);
      expect(span.firstChild!.nodeType).toBe(Node.TEXT_NODE);
      expect(span.textContent).toBe(span.textContent!.trim());
    }
  });
});

// ---- Trail rung (Requirement 8, Requirement 12 criterion 10): the stacked layout ----

const classesOf = (el: Element) => el.className.split(/\s+/);

/** A broken Timed result: the Article pick is a decoy, so the fix line shows the right Article. */
async function toBrokenResult(app: App) {
  const { user } = app;
  await openTimed(user);
  await pick(user, "Keyword", TERMS[0]!);
  await pick(user, "Chapter", TERMS[1]!);
  await pick(user, "Article", "Article 482");
  await user.click(screen.getByRole("button", { name: FIXED.checkButton }));
}

function expectStacked(host: HTMLElement) {
  const wording = host.querySelector<HTMLElement>("[lang]")!;
  const pill = wording.nextElementSibling as HTMLElement;
  expect(classesOf(wording)).toContain("block");
  expect(classesOf(pill)).toEqual(expect.arrayContaining(["block", "w-fit", "whitespace-nowrap"]));
  expect(pill.textContent).toBe(FIXTURE_EDITION_LABEL);
  expect(pill.hasAttribute("tabindex")).toBe(false);
  expect(["BUTTON", "A", "INPUT"]).not.toContain(pill.tagName);
  expect(pill.hasAttribute("lang")).toBe(false);
  expect(pill.previousElementSibling).toBe(wording);
}

describe("MU-D6: the wording and the pill on their own lines", () => {
  it("stacks them on an option button, a rung contact, and the fix line", async () => {
    const app = renderApp({ pack: checkedPackFor(TERMS), on: true });
    await openTimed(app.user);
    const optionHost = within(screen.getByRole("group", { name: "Keyword" }))
      .getAllByRole("button")
      .map((b) => b.lastElementChild as HTMLElement)
      .find((h) => h.querySelector("[lang]"))!;
    expectStacked(optionHost);
    app.unmount();
    const second = renderApp({ pack: checkedPackFor(TERMS), on: true });
    await toBrokenResult(second);
    const contactHost = document.querySelector<HTMLElement>('ol > li[data-n="1"] > span:nth-child(2)')!;
    expectStacked(contactHost);
    const fixHost = screen.getByText(/^Right pick:/).firstElementChild as HTMLElement;
    expectStacked(fixHost);
  });

  it("closes the right pick line with a period in the English text, before the wording and the pill", async () => {
    const app = renderApp({ pack: checkedPackFor(TERMS), on: true });
    await toBrokenResult(app);
    const line = screen.getByText(/^Right pick:/);
    const host = line.firstElementChild as HTMLElement;
    expect(host.childNodes).toHaveLength(5);
    expect(host.childNodes[0]!.nodeType).toBe(Node.TEXT_NODE);
    expect(host.childNodes[0]!.textContent).toBe(`${TERMS[2]}.`);
    expect(host.childNodes[1]!.textContent).toBe(" ");
    expect((host.childNodes[2] as HTMLElement).getAttribute("lang")).toBe(FIXTURE_LANGUAGE);
    expect(host.childNodes[3]!.textContent).toBe(" ");
    expect(host.childNodes[4]!.textContent).toBe(FIXTURE_EDITION_LABEL);
    expect(line.textContent).toBe(`Right pick: ${TERMS[2]}. ${fixtureWording(2)} ${FIXTURE_EDITION_LABEL}`);
    // The period sits before the wording only: nothing closes the line after the pill.
    expect(line.lastChild).toBe(host);
  });

  it("closes the right pick line inside one bare span when no wording shows", async () => {
    for (const options of [{ on: false }, { on: true, pack: makePack([]) }] as const) {
      const app = renderApp(options);
      await toBrokenResult(app);
      const host = screen.getByText(/^Right pick:/).firstElementChild as HTMLElement;
      expect(host.outerHTML).toBe(`<span>${TERMS[2]}.</span>`);
      app.unmount();
    }
  });

  it("makes the DOM with no Wording_Result equal to the DOM with the feature off, on the rung and the fix line", async () => {
    const hosts = async (options: AppOptions) => {
      const app = renderApp(options);
      await toBrokenResult(app);
      const out = [...document.querySelectorAll<HTMLElement>("ol > li > span:nth-child(2)")].map((h) => h.outerHTML);
      out.push((screen.getByText(/^Right pick:/).firstElementChild as HTMLElement).outerHTML);
      app.unmount();
      return out;
    };
    expect(await hosts({ on: true, pack: makePack([]) })).toEqual(await hosts({ on: false }));
  });

  it("keeps the complete visible text of an option button in its accessible name, in order", async () => {
    const app = renderApp({ pack: checkedPackFor(TERMS), on: true });
    await openTimed(app.user);
    const buttons = within(screen.getByRole("group", { name: "Keyword" })).getAllByRole("button");
    const withWording = buttons.filter((b) => b.querySelector("[lang]"));
    expect(withWording.length).toBeGreaterThan(0);
    for (const b of withWording) {
      expect(b).toHaveAccessibleName((b.textContent ?? "").replace(/\s+/g, " ").trim());
      const text = b.textContent ?? "";
      expect(text.indexOf(TERMS[0]!)).toBeLessThan(text.indexOf(fixtureWording(0)));
      expect(text.indexOf(fixtureWording(0))).toBeLessThan(text.indexOf(FIXTURE_EDITION_LABEL));
    }
  });

  it("shows the pill label as the pack gives it and capitalizes it by a style only", async () => {
    const app = renderApp({ pack: checkedPackFor(TERMS), on: true });
    await toBrokenResult(app);
    const pill = document.querySelector<HTMLElement>('ol > li[data-n="1"] [lang] + span')!;
    expect(pill.textContent).toBe(FIXTURE_EDITION_LABEL);
    expect(classesOf(pill)).toContain("uppercase");
    const wording = pill.previousElementSibling as HTMLElement;
    expect(classesOf(wording)).not.toContain("uppercase");
  });
});
