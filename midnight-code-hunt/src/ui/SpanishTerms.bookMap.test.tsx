// Uses fictional fixtures only. Not real NEC content.
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { lookupTerm } from "@sentinel/skeleton-core";
import { describe, expect, it } from "vitest";
import { articleWithPartsDrill } from "../../test/fixtures/fixtureDrills";
import { FIXTURE_EDITION_LABEL, PARTS_DRILL_TERMS, checkedPackFor } from "../../test/fixtures/spanishPacks";
import { createFakeClock } from "../../test/support/fakeClock";
import { memoryStorage, names } from "../../test/support/appHarness";
import { AppView } from "../App";
import { FIXED } from "../copy/strings";
import { createBestTimesStore } from "../logic/bestTimes";
import { filterDrills } from "../logic/filterDrills";
import { SPANISH_CHOICE_KEY } from "../logic/spanishTerms";
import { BestTimesContext, ClockContext, NamesContext } from "./providers";
import { SpanishTermsProvider } from "./SpanishTerms";

// MU-D3. Validates: Requirements 2.3, 9.6
// With Spanish Book Terms on, the rung shows the wording and the markers show the English text only.

const TERMS: readonly string[] = Object.values(PARTS_DRILL_TERMS);
const pack = checkedPackFor(TERMS);
const steps: Array<[string, string]> = [
  ["Keyword", PARTS_DRILL_TERMS.keyword],
  ["Chapter", PARTS_DRILL_TERMS.chapter],
];

async function guidedWithPicks(on: boolean) {
  const user = userEvent.setup();
  const choice = memoryStorage();
  if (on) choice.setItem(SPANISH_CHOICE_KEY, "true");
  render(
    <ClockContext.Provider value={createFakeClock(0)}>
      <BestTimesContext.Provider value={createBestTimesStore(memoryStorage())}>
        <NamesContext.Provider value={names}>
          <SpanishTermsProvider storage={choice} lookup={(t) => lookupTerm(pack, t)} language={pack.language}>
            <AppView entries={filterDrills([articleWithPartsDrill], "test")} buildMode="test" />
          </SpanishTermsProvider>
        </NamesContext.Provider>
      </BestTimesContext.Provider>
    </ClockContext.Provider>,
  );
  await user.click(screen.getByRole("button", { name: new RegExp(`^${FIXED.modeGuided}.*${articleWithPartsDrill.def.label}`) }));
  for (const [group, term] of steps) {
    const g = screen.getAllByRole("group", { name: group }).at(-1)!;
    await user.click(within(g).getAllByRole("button").find((b) => (b.textContent ?? "").startsWith(term))!);
  }
  return document.querySelector<HTMLElement>(".bm-strip")!;
}

describe("MU-D3: English only on the markers", () => {
  it("keeps the Spanish wording on the rung and off the Strip, and the Strip is the same on and off", async () => {
    const on = await guidedWithPicks(true);
    expect(document.querySelectorAll("ol[data-rung] [lang]").length).toBeGreaterThan(0);
    expect(on.querySelectorAll("[lang]")).toHaveLength(0);
    expect(on.textContent).not.toContain(FIXTURE_EDITION_LABEL);
    const values = [...on.querySelectorAll(".bm-marker-value")].map((v) => v.textContent);
    expect(values).toEqual(steps.map(([, term]) => term));
    const onHtml = on.outerHTML;
    cleanup();
    const off = await guidedWithPicks(false);
    expect(off.outerHTML).toBe(onHtml);
  });
});
