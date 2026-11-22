// D2: the shipped-state test. It is the only home of this test.
//
// It renders the shipped drills through the real picker and both modes with the feature on, using
// the shipped pack as it is in the repository. It reads that pack at run time to learn what to
// expect, so it holds no wording as a literal, no accented character, and no count of checked
// entries. It stays true while no entry is checked, and it stays true after the founder checks
// entries. This file does not import the reading-level measure. It never changes the pack.
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { lookupTerm } from "@sentinel/skeleton-core";
import { createFakeClock } from "../../test/support/fakeClock";
import { AppView } from "../App";
import { FIXED, PROSE } from "../copy/strings";
import { checkedNames2023 } from "../data/checkedNames2023";
import { checkedNames2026 } from "../data/checkedNames2026";
import { DRILL_LIBRARY } from "../data/drillLibrary";
import { termPackEs2023 } from "../data/termPack.es2023";
import { createBestTimesStore } from "../logic/bestTimes";
import { buildNamesIndex } from "../logic/displayName";
import { filterDrills } from "../logic/filterDrills";
import { SPANISH_CHOICE_KEY } from "../logic/spanishTerms";
import { optionsAt, resolvePath, treeFor } from "../logic/stepEngine";
import { availableMethods, defaultMethod, METHOD_LABELS } from "../model/methods";
import type { DrillRecord, MethodId } from "../model/types";
import { BestTimesContext, ClockContext, NamesContext } from "./providers";
import { SpanishTermsProvider } from "./SpanishTerms";

const names = buildNamesIndex({ y2023: checkedNames2023, y2026: checkedNames2026 });
const entries = filterDrills(DRILL_LIBRARY, "test");

/** Every place the app shows the English text of an option or of a trail step. */
const HOSTS = [
  'button[aria-pressed] > span:last-child', // Timed option
  '[role="group"] > button:not([aria-pressed]) > span:first-child', // Guided open option
  '[role="group"] > p > span:nth-child(2)', // Guided accepted pick
  "ol > li > span:nth-child(2):not(.tr-badge)", // result row, Guided end row, and rung pick; a state badge is not a pick host
].join(", ");

const englishOf = (host: HTMLElement): string =>
  host.firstChild?.nodeType === Node.TEXT_NODE ? (host.firstChild.nodeValue ?? "") : (host.textContent ?? "");

/** The pack's own fields, read at run time. */
const packFacts = () => ({
  language: termPackEs2023.language,
  label: termPackEs2023.editionLabel,
  anyChecked: termPackEs2023.entries.some((e) => e.checked),
});

/**
 * Checks the screen on display. For each English text, wording renders if and only if the lookup
 * over the shipped pack returns a wording result for exactly that text.
 */
function auditScreen(expectHosts = true): number {
  const { language, label, anyChecked } = packFacts();
  const hosts = [...document.body.querySelectorAll<HTMLElement>(HOSTS)];
  // A drill, result, or end screen always shows English texts, so this cannot pass by finding none.
  if (expectHosts) expect(hosts.length).toBeGreaterThan(0);
  let withWording = 0;
  for (const host of hosts) {
    const english = englishOf(host);
    const result = lookupTerm(termPackEs2023, english);
    if ("wording" in result) {
      withWording += 1;
      expect(host.textContent).toBe(`${english} ${result.wording} ${result.editionLabel}`);
      const wording = host.querySelector<HTMLElement>("[lang]");
      expect(wording?.getAttribute("lang")).toBe(language);
      expect(wording?.textContent).toBe(result.wording);
      expect(wording?.nextElementSibling?.textContent).toBe(result.editionLabel);
    } else {
      // Unchecked, hold, not_in_book, or missing: English alone, nothing added.
      expect(host.childNodes).toHaveLength(1);
      expect(host.textContent).toBe(english);
      expect(host.querySelector("[lang]")).toBeNull();
    }
  }
  // Wording appears for no other text: the wording elements are exactly those counted above.
  expect(document.body.querySelectorAll("[lang]")).toHaveLength(withWording);
  // No edition label appears without wording. The founder prose line names the edition in words,
  // inside a paragraph, so only a stand-alone label element counts.
  const labelEls = [...document.body.querySelectorAll("span")].filter((s) => s.textContent === label);
  expect(labelEls).toHaveLength(withWording);
  // No placeholder, error, warning, or empty-state message.
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.queryByText(PROSE.pickerNoDrillsDev)).toBeNull();
  expect(screen.queryByText(PROSE.pickerComingSoon)).toBeNull();
  if (!anyChecked) {
    // While no entry of the shipped pack is checked, nothing renders anywhere.
    expect(document.body.querySelectorAll("[lang]")).toHaveLength(0);
    expect(labelEls).toHaveLength(0);
  }
  return withWording;
}

function renderShipped() {
  const user = userEvent.setup();
  const choice = { getItem: (k: string) => (k === SPANISH_CHOICE_KEY ? "true" : null), setItem: () => {} };
  const bestData = new Map<string, string>();
  const best = {
    getItem: (k: string) => bestData.get(k) ?? null,
    setItem: (k: string, v: string) => void bestData.set(k, v),
  };
  const view = render(
    <ClockContext.Provider value={createFakeClock(0)}>
      <BestTimesContext.Provider value={createBestTimesStore(best)}>
        <NamesContext.Provider value={names}>
          {/* The real provider with its defaults: the shipped pack and the real lookup. */}
          <SpanishTermsProvider storage={choice}>
            <AppView entries={entries} buildMode="test" />
          </SpanishTermsProvider>
        </NamesContext.Provider>
      </BestTimesContext.Provider>
    </ClockContext.Provider>,
  );
  return { user, ...view };
}

/** Picks the first correct option at every click, auditing the screen after each pick. */
async function walkCorrect(user: ReturnType<typeof userEvent.setup>, drill: DrillRecord, method: MethodId) {
  const tree = treeFor(drill, method);
  const picks: string[] = [];
  for (;;) {
    const options = optionsAt(tree, picks, picks.length);
    if (options === undefined || options.length === 0) break;
    const at = options.findIndex((o) => o.role === "correct");
    expect(at).toBeGreaterThanOrEqual(0);
    const group = screen.getAllByRole("group").at(-1)!;
    await user.click(within(group).getAllByRole("button")[at]!);
    picks.push(options[at]!.value);
    auditScreen();
    const last = resolvePath(tree, picks)!.at(-1)!;
    if (last.next === undefined) break;
  }
}

const cases = entries.flatMap(({ drill }) =>
  availableMethods(drill).flatMap((method) =>
    (["timed", "guided"] as const).map((mode) => ({
      name: `${drill.def.id} / ${method} / ${mode}`,
      drill,
      method,
      mode,
    })),
  ),
);

describe("D2: the shipped pack with the feature on", () => {
  it("has shipped drills to render", () => {
    expect(entries.length).toBeGreaterThan(0);
    expect(cases.length).toBeGreaterThan(0);
  });

  it("shows the picker with the control and no wording", () => {
    renderShipped();
    expect(screen.getByRole("checkbox", { name: FIXED.spanishBookTerms })).toBeChecked();
    expect(auditScreen(false)).toBe(0);
  });

  it.each(cases)("renders $name from the pack as it is", async ({ drill, method, mode }) => {
    const { user } = renderShipped();
    const label = drill.def.label;
    const open =
      mode === "timed"
        ? new RegExp(`${FIXED.modeTimed}.*${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`)
        : new RegExp(`^${FIXED.modeGuided}\\b.*${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`);
    await user.click(screen.getByRole("button", { name: open }));
    if (method !== defaultMethod(drill)) {
      await user.click(screen.getByRole("radio", { name: new RegExp(`^${METHOD_LABELS[method]}`) }));
    }
    auditScreen();
    await walkCorrect(user, drill, method);
    if (mode === "timed") {
      await user.click(screen.getByRole("button", { name: FIXED.checkButton }));
    } else {
      await user.click(screen.getByRole("button", { name: FIXED.showFullPathButton }));
    }
    auditScreen();
  });
});
