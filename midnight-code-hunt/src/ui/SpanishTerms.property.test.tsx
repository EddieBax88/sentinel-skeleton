// Feature: spanish-book-terms, P1 to P4 (properties that render).
// Placeholder strings and fictional drills only. The shipped pack is never changed here, and no
// wording or label is typed into an assertion. Each property runs at least 100 generated cases.
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import fc from "fast-check";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import type { TermEntry, TermPack } from "@sentinel/skeleton-core";
import {
  articleWithPartsDrill,
  FIXTURE_DRILLS,
} from "../../test/fixtures/fixtureDrills";
import { GUIDED_FIXTURE_DRILLS } from "../../test/fixtures/guidedDrills";
import {
  checkedEntry,
  fixtureWording,
  makePack,
  PARTS_DRILL_TERMS,
} from "../../test/fixtures/spanishPacks";
import { createFakeClock } from "../../test/support/fakeClock";
import { AppView } from "../App";
import { FIXED } from "../copy/strings";
import { bestKey, createBestTimesStore } from "../logic/bestTimes";
import { buildNamesIndex } from "../logic/displayName";
import { filterDrills } from "../logic/filterDrills";
import { gradeAttempt } from "../logic/grading";
import type { ResultModel, ResultRow } from "../logic/grading";
import { createGuidedReducer, guidedPathRows, viewGuided } from "../logic/guided";
import type { GuidedState } from "../logic/guided";
import { SPANISH_CHOICE_KEY } from "../logic/spanishTerms";
import { optionsAt, resolvePath, treeFor, viewFlow } from "../logic/stepEngine";
import type { FlowView } from "../logic/stepEngine";
import { availableMethods } from "../model/methods";
import type { DrillRecord, MethodId } from "../model/types";
import { GuidedEndScreen } from "./GuidedEndScreen";
import { GuidedStepFlow } from "./GuidedStepFlow";
import { BestTimesContext, ClockContext, NamesContext } from "./providers";
import { ResultScreen } from "./ResultScreen";
import { SpanishTermsProvider } from "./SpanishTerms";
import { StepFlow } from "./StepFlow";

// Call through to the real Core functions. gradeTrail is wrapped so a test can read its inputs.
vi.mock("@sentinel/skeleton-core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@sentinel/skeleton-core")>();
  return { ...actual, gradeTrail: vi.fn(actual.gradeTrail) };
});
import { gradeTrail, lookupTerm } from "@sentinel/skeleton-core";

const RUNS = { numRuns: 100 };
const noop = () => {};
const names = buildNamesIndex({
  y2023: { edition: 2023, entries: [] },
  y2026: { edition: 2026, entries: [] },
});

const storageWith = (on: boolean) => ({
  getItem: (key: string) => (on && key === SPANISH_CHOICE_KEY ? "true" : null),
  setItem: () => {},
});

/** Mounts a component under the real provider with a fixture pack, feature on or off. */
function mount(ui: ReactElement, pack: TermPack, on: boolean) {
  return render(
    <NamesContext.Provider value={names}>
      <SpanishTermsProvider
        storage={storageWith(on)}
        lookup={(text) => lookupTerm(pack, text)}
        language={pack.language}
      >
        {ui}
      </SpanishTermsProvider>
    </NamesContext.Provider>,
  );
}

// ---- A small harness: the real option component and the real result screen -----------------

function flowFor(texts: readonly string[]): FlowView {
  return {
    steps: [
      {
        label: "keyword",
        clicks: [
          {
            depth: 0,
            level: "keyword",
            options: texts.map((text, i) => ({ value: `v${i}`, text, selected: false })),
          },
        ],
      },
    ],
    pathEnded: false,
    showRowNote: false,
  };
}

function modelFor(texts: readonly string[]): ResultModel {
  const rows: ResultRow[] = texts.map((text, i) =>
    i === 0
      ? { kind: "keyword", pickText: text, verdict: "correct" }
      : { kind: "step", level: "section", pickText: text, verdict: "correct", synthetic: false },
  );
  return {
    overall: "correct",
    rows,
    matched: true,
    matchedMovedFrom: false,
    verdictsAgainst: "2026",
    timeUp: false,
    elapsedSeconds: 1,
    answer: "placeholder answer",
    citation: "placeholder citation",
    hint: "placeholder hint",
  };
}

function harness(texts: readonly string[]): ReactElement {
  return (
    <>
      <StepFlow view={flowFor(texts)} onPick={noop} />
      <ResultScreen model={modelFor(texts)} onTryAgain={noop} onBack={noop} />
    </>
  );
}

/** The element holding the English text of each option, and of each result row, in order. */
function hostsOf(container: HTMLElement) {
  return {
    options: [...container.querySelectorAll<HTMLElement>("button[aria-pressed] > span:last-child")],
    rows: [...container.querySelectorAll<HTMLElement>("ol > li > span:nth-child(2)")],
  };
}

type Expected = { wording: string; label: string; lang: string } | undefined;

function checkHost(host: HTMLElement, term: string, expected: Expected) {
  expect(host.hasAttribute("lang")).toBe(false);
  if (expected === undefined) {
    expect(host.childNodes).toHaveLength(1);
    expect(host.textContent).toBe(term);
    expect(host.querySelector("[lang]")).toBeNull();
    return;
  }
  expect(host.textContent).toBe(`${term} ${expected.wording} ${expected.label}`);
  const wording = host.querySelector<HTMLElement>("[lang]")!;
  expect(wording.getAttribute("lang")).toBe(expected.lang);
  expect(wording.textContent).toBe(expected.wording);
  const label = wording.nextElementSibling as HTMLElement;
  expect(label.textContent).toBe(expected.label);
  expect(label.hasAttribute("lang")).toBe(false);
}

// ---- P1 ---------------------------------------------------------------------------------------

describe("P1: unchecked, hold, and not_in_book entries never render wording", () => {
  const arbKind = fc.record({
    status: fc.constantFrom("found" as const, "hold" as const, "not_in_book" as const),
    checked: fc.boolean(),
    hasWording: fc.boolean(),
  });

  it("renders wording only for a checked found entry that holds wording", () => {
    fc.assert(
      fc.property(fc.array(arbKind, { minLength: 1, maxLength: 8 }), fc.boolean(), (kinds, extra) => {
        const terms = kinds.map((_, i) => `placeholder term ${i}`);
        // A hold or not_in_book entry is given wording and a true flag on purpose.
        const entries: TermEntry[] = kinds.map((k, i) => ({
          english: terms[i]!,
          status: k.status,
          checked: k.checked,
          ...(k.hasWording || k.status !== "found" ? { wording: fixtureWording(i) } : {}),
        }));
        const pack = makePack(entries);
        const shown = extra ? [...terms, "placeholder missing term"] : terms;
        const view = mount(harness(shown), pack, true);
        try {
          const { options, rows } = hostsOf(view.container);
          expect(options).toHaveLength(shown.length);
          expect(rows).toHaveLength(shown.length);
          shown.forEach((term, i) => {
            const k = kinds[i];
            const qualifies = k !== undefined && k.status === "found" && k.checked && k.hasWording;
            const expected: Expected = qualifies
              ? { wording: fixtureWording(i), label: pack.editionLabel, lang: pack.language }
              : undefined;
            checkHost(options[i]!, term, expected);
            checkHost(rows[i]!, term, expected);
            if (!qualifies && k !== undefined) {
              expect(view.container.textContent).not.toContain(fixtureWording(i));
            }
          });
        } finally {
          view.unmount();
        }
      }),
      RUNS,
    );
  });
});

// ---- P2 ---------------------------------------------------------------------------------------

describe("P2: the language tag and the label come from the pack under test", () => {
  const word = fc.stringMatching(/^[a-z]{3,8}$/);

  it("renders the generated tag as lang and the generated label, on an option and on a row", () => {
    fc.assert(
      fc.property(
        word,
        word,
        fc.integer({ min: 1000, max: 9999 }),
        fc.array(word, { minLength: 1, maxLength: 4 }),
        (tagWord, labelWord, year, wordingWords) => {
          const tag = `zz-${tagWord}`;
          const editionLabel = `placeholder ${labelWord} ${year}`;
          const terms = wordingWords.map((_, i) => `placeholder term ${i}`);
          const wordings = wordingWords.map((w) => `placeholder wording ${w}`);
          const pack = makePack(
            terms.map((t, i) => checkedEntry(t, wordings[i]!)),
            { language: tag, editionLabel },
          );
          const view = mount(harness(terms), pack, true);
          try {
            const { options, rows } = hostsOf(view.container);
            terms.forEach((term, i) => {
              const expected = { wording: wordings[i]!, label: editionLabel, lang: tag };
              checkHost(options[i]!, term, expected);
              checkHost(rows[i]!, term, expected);
            });
            // The tag is on the wording elements only.
            const tagged = view.container.querySelectorAll("[lang]");
            expect(tagged).toHaveLength(terms.length * 2);
            for (const el of tagged) expect(el.getAttribute("lang")).toBe(tag);
          } finally {
            view.unmount();
          }
        },
      ),
      RUNS,
    );
  });
});

// ---- P3 ---------------------------------------------------------------------------------------

describe("P3: a term that is not the exact entry term renders no wording", () => {
  const bases = [
    "placeholder term alpha",
    "placeholder term beta gamma",
    "placeholder delta",
    "placeholder sigma omega term",
  ];

  type Kind = "insert" | "delete" | "change" | "capitals" | "embed";
  function mutate(base: string, kind: Kind, at: number, ch: string, pad: string): string {
    // An inner position: never the first or the last character.
    const p = 1 + (at % (base.length - 2));
    switch (kind) {
      case "insert":
        return base.slice(0, p) + ch + base.slice(p);
      case "delete":
        return base.slice(0, p) + base.slice(p + 1);
      case "change":
        return base.slice(0, p) + (ch === base[p] ? "#" : ch) + base.slice(p + 1);
      case "capitals":
        return base.toUpperCase();
      case "embed":
        return `${pad} ${base} ${pad}`;
    }
  }

  it("shows English alone for every inner change, capitals change, and longer text", () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...bases),
        fc.constantFrom<Kind>("insert", "delete", "change", "capitals", "embed"),
        fc.nat(),
        fc.constantFrom("x", "q", "7", "-", "Z"),
        fc.constantFrom("around", "beside"),
        (base, kind, at, ch, pad) => {
          const mutated = mutate(base, kind, at, ch, pad);
          expect(mutated.trim()).not.toBe(base);
          const pack = makePack([checkedEntry(base, fixtureWording(0))]);
          const view = mount(harness([base, mutated]), pack, true);
          try {
            const { options, rows } = hostsOf(view.container);
            const expected = { wording: fixtureWording(0), label: pack.editionLabel, lang: pack.language };
            // The exact term still renders wording, so this property cannot pass by showing nothing.
            checkHost(options[0]!, base, expected);
            checkHost(rows[0]!, base, expected);
            checkHost(options[1]!, mutated, undefined);
            checkHost(rows[1]!, mutated, undefined);
          } finally {
            view.unmount();
          }
        },
      ),
      RUNS,
    );
  });
});

// ---- P4 ---------------------------------------------------------------------------------------

describe("P4: turning the feature on or off changes only the feature's own text", () => {
  const ALL_DRILLS: readonly DrillRecord[] = [...FIXTURE_DRILLS, ...GUIDED_FIXTURE_DRILLS];

  const squash = (html: string): string =>
    html.replace(/_r_[a-z0-9]+_/g, "_r_").replace(/\s+/g, " ").replace(/> /g, ">").replace(/ </g, "<");

  /** The HTML with the wording, the label, the spaces around them, and the indicator removed. */
  function stripFeature(html: string): string {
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
  }

  function walkPicks(drill: DrillRecord, method: MethodId, choices: readonly number[]): string[] {
    const tree = treeFor(drill, method);
    const picks: string[] = [];
    for (let depth = 0; depth < choices.length; depth += 1) {
      const options = optionsAt(tree, picks, depth);
      if (options === undefined || options.length === 0) break;
      picks.push(options[choices[depth]! % options.length]!.value);
    }
    return picks;
  }

  /** A pack that checks a seed-chosen subset of the given texts, one entry per distinct text. */
  function packFor(texts: readonly string[], seed: number): TermPack {
    const distinct = [...new Set(texts)];
    const chosen = distinct.filter((_, i) => ((seed >> (i % 24)) & 1) === 1);
    return makePack(chosen.map((t, i) => checkedEntry(t, fixtureWording(i))));
  }

  const arbScenario = fc.record({
    drillIx: fc.integer({ min: 0, max: ALL_DRILLS.length - 1 }),
    secondMethod: fc.boolean(),
    choices: fc.array(fc.nat(30), { minLength: 1, maxLength: 8 }),
    seed: fc.nat(),
    elapsed: fc.integer({ min: 0, max: 120 }),
  });

  function sameHtml(ui: ReactElement, texts: readonly string[], seed: number): boolean {
    const pack = packFor(texts, seed);
    const offView = mount(ui, pack, false);
    const off = offView.container.innerHTML;
    offView.unmount();
    const onView = mount(ui, pack, true);
    const on = onView.container.innerHTML;
    onView.unmount();
    expect(stripFeature(on)).toBe(squash(off));
    expect(off).not.toContain("lang=");
    return on.includes("lang=");
  }

  it("Timed: option order, verdicts, the overall result, and times are identical on and off", () => {
    let sawWording = 0;
    fc.assert(
      fc.property(arbScenario, (s) => {
        const drill = ALL_DRILLS[s.drillIx]!;
        const methods = availableMethods(drill);
        const method = methods[s.secondMethod ? 1 : 0] ?? methods[0]!;
        const picks = walkPicks(drill, method, s.choices);
        if (picks.length === 0) return;
        const tree = treeFor(drill, method);
        const view = viewFlow(tree, picks, names);
        const model = gradeAttempt(drill, method, resolvePath(tree, picks) ?? [], names, {
          timeUp: false,
          elapsedSeconds: s.elapsed,
        });
        const texts = [
          ...view.steps.flatMap((st) => st.clicks.flatMap((c) => c.options.map((o) => o.text))),
          ...model.rows.flatMap((r) => ("pickText" in r && r.pickText !== undefined ? [r.pickText] : [])),
        ];
        const ui = (
          <>
            <StepFlow view={view} onPick={noop} />
            <ResultScreen model={model} onTryAgain={noop} onBack={noop} />
          </>
        );
        if (sameHtml(ui, texts, s.seed)) sawWording += 1;
      }),
      RUNS,
    );
    expect(sawWording).toBeGreaterThan(0);
  });

  it("Guided: option order, accepted picks, and the end rows are identical on and off", () => {
    let sawWording = 0;
    fc.assert(
      fc.property(arbScenario, (s) => {
        const drill = ALL_DRILLS[s.drillIx]!;
        const reducer = createGuidedReducer();
        let state: GuidedState = reducer({ phase: "idle" }, { type: "START", drill });
        if (state.phase !== "guiding") return;
        const methods = availableMethods(drill);
        const wanted = methods[s.secondMethod ? 1 : 0] ?? methods[0]!;
        if (state.method !== wanted) state = reducer(state, { type: "SELECT_METHOD", method: wanted });
        for (const choice of s.choices) {
          if (state.phase !== "guiding") break;
          const options = optionsAt(treeFor(drill, state.method), state.picks, state.picks.length);
          if (options === undefined || options.length === 0) break;
          const value = options[choice % options.length]!.value;
          state = reducer(state, { type: "PICK", depth: state.picks.length, value });
        }
        if (state.phase !== "guiding") return;
        const view = viewGuided(state, names);
        const rows = state.picks.length > 0 ? guidedPathRows(drill, state.method, state.picks, names) : [];
        const texts = [
          ...view.flow.steps.flatMap((st) => st.clicks.flatMap((c) => c.options.map((o) => o.text))),
          ...rows.flatMap((r) => (r.kind === "row-line" ? [] : [r.pickText])),
        ];
        const ui = (
          <>
            <GuidedStepFlow view={view} onPick={noop} />
            {state.picks.length > 0 ? (
              <GuidedEndScreen
                drill={drill}
                method={state.method}
                picks={state.picks}
                onRunTimed={noop}
                onBack={noop}
              />
            ) : null}
          </>
        );
        if (sameHtml(ui, texts, s.seed)) sawWording += 1;
      }),
      RUNS,
    );
    expect(sawWording).toBeGreaterThan(0);
  });

  it("calls grading with the same inputs and saves the same best time, on and off", async () => {
    const entries = filterDrills([articleWithPartsDrill], "test");
    const terms: string[] = Object.values(PARTS_DRILL_TERMS);
    const groups = ["Keyword", "Chapter", "Article", "Part", "Section"];

    async function journey(on: boolean) {
      vi.mocked(gradeTrail).mockClear();
      const bestData = new Map<string, string>();
      const best = {
        getItem: (k: string) => bestData.get(k) ?? null,
        setItem: (k: string, v: string) => void bestData.set(k, v),
      };
      const user = userEvent.setup();
      const pack = makePack(terms.map((t, i) => checkedEntry(t, fixtureWording(i))));
      const view = render(
        <ClockContext.Provider value={createFakeClock(0)}>
          <BestTimesContext.Provider value={createBestTimesStore(best)}>
            <NamesContext.Provider value={names}>
              <SpanishTermsProvider
                storage={storageWith(on)}
                lookup={(t) => lookupTerm(pack, t)}
                language={pack.language}
              >
                <AppView entries={entries} buildMode="test" />
              </SpanishTermsProvider>
            </NamesContext.Provider>
          </BestTimesContext.Provider>
        </ClockContext.Provider>,
      );
      await user.click(
        screen.getByRole("button", {
          name: new RegExp(`${FIXED.modeTimed}.*${articleWithPartsDrill.def.label}`),
        }),
      );
      for (let i = 0; i < groups.length; i += 1) {
        const g = screen.getAllByRole("group", { name: groups[i]! }).at(-1)!;
        const esc = terms[i]!.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        await user.click(within(g).getByRole("button", { name: new RegExp(`^\\s*${esc}(\\s|$)`) }));
      }
      await user.click(screen.getByRole("button", { name: FIXED.checkButton }));
      const result = {
        calls: JSON.stringify(vi.mocked(gradeTrail).mock.calls),
        best: JSON.stringify([...bestData.entries()]),
        resultList: [...document.querySelectorAll("ol > li")].map(
          (li) => li.lastElementChild?.textContent,
        ),
      };
      view.unmount();
      return result;
    }

    const off = await journey(false);
    const on = await journey(true);
    expect(off.calls).not.toBe("[]");
    expect(on.calls).toBe(off.calls);
    expect(on.best).toBe(off.best);
    expect(off.best).toContain(bestKey(articleWithPartsDrill.def.id, "toc"));
    expect(on.resultList).toEqual(off.resultList);
  });
});
