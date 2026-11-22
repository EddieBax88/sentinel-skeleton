// Shared harness for rendered tests: the app with fixture drills, a fake clock, and memory storage.
// Uses fictional fixtures only.
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { AppView } from "../../src/App";
import { FIXED } from "../../src/copy/strings";
import { createBestTimesStore, type StorageLike } from "../../src/logic/bestTimes";
import { CHAPTER_LABELS } from "../../src/logic/chapters";
import { buildNamesIndex } from "../../src/logic/displayName";
import { filterDrills, type DrillEntry } from "../../src/logic/filterDrills";
import type { DrillRecord } from "../../src/model/types";
import { BestTimesContext, ClockContext, NamesContext } from "../../src/ui/providers";
import { articleWithPartsDrill } from "../fixtures/fixtureDrills";
import { guidedKeywordSectionWhyDrill } from "../fixtures/guidedDrills";
import { createFakeClock, type FakeClock } from "./fakeClock";

export type User = ReturnType<typeof userEvent.setup>;

export const names = buildNamesIndex({
  y2023: { edition: 2023, entries: [] },
  y2026: { edition: 2026, entries: [] },
});

export function memoryStorage(): StorageLike {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

export interface HarnessOptions {
  drills?: readonly DrillRecord[];
  clock?: FakeClock;
  storage?: StorageLike;
  /** Wraps the app, for example in a provider a later task adds. */
  wrap?: (children: ReactNode) => ReactNode;
}

export function renderApp(options: HarnessOptions = {}) {
  const drills = options.drills ?? [articleWithPartsDrill];
  const entries: DrillEntry[] = filterDrills([...drills], "test");
  const clock = options.clock ?? createFakeClock(0);
  const user = userEvent.setup();
  const store = createBestTimesStore(options.storage ?? memoryStorage());
  const app = (
    <ClockContext.Provider value={clock}>
      <BestTimesContext.Provider value={store}>
        <NamesContext.Provider value={names}>
          <AppView entries={entries} buildMode="test" />
        </NamesContext.Provider>
      </BestTimesContext.Provider>
    </ClockContext.Provider>
  );
  const view = render(<>{options.wrap ? options.wrap(app) : app}</>);
  return { ...view, clock, user, advance: (ms: number) => act(() => clock.advance(ms)) };
}

export async function pick(user: User, group: string, name: string) {
  const g = screen.getAllByRole("group", { name: group }).at(-1)!;
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  await user.click(within(g).getByRole("button", { name: new RegExp(`^\\s*${esc}\\s*$`) }));
}

export const modeButton = (mode: string, label?: string) =>
  screen.getByRole("button", {
    name: label === undefined ? new RegExp(`^${mode}\\b`) : new RegExp(`${mode}.*${label}`),
  });

export async function openTimed(user: User, drill: DrillRecord = articleWithPartsDrill) {
  await user.click(modeButton(FIXED.modeTimed, drill.def.label));
}

/** The five correct picks of `articleWithPartsDrill`. */
export async function walkArticle(user: User) {
  await pick(user, "Keyword", "Fictional gizmo wiring");
  await pick(user, "Chapter", "Ch 4 Use: equipment");
  await pick(user, "Article", "Article 481");
  await pick(user, "Part", "Part II");
  await pick(user, "Section", "481.12");
}

export const checkButton = () => screen.getByRole("button", { name: FIXED.checkButton });

/** Timed result of `articleWithPartsDrill` with every pick correct. */
export async function toCorrectResult(user: User) {
  await openTimed(user);
  await walkArticle(user);
  await user.click(checkButton());
}

/** Timed result with a wrong article and no more picks (fault at step 3). */
export async function toBrokenResult(user: User) {
  await openTimed(user);
  await pick(user, "Keyword", "Fictional gizmo wiring");
  await pick(user, "Chapter", "Ch 4 Use: equipment");
  await pick(user, "Article", "Article 482");
  await user.click(checkButton());
}

/** Guided drill screen of the table-of-contents fixture, no picks yet. */
export async function openGuidedToc(user: User, label?: string) {
  await user.click(modeButton(FIXED.modeGuided, label));
  await user.click(screen.getByRole("radio", { name: /Table of Contents Lookup/ }));
}

export async function walkGuidedToc(user: User) {
  await pick(user, "Keyword", "Fictional gadgets");
  await pick(user, "Chapter", CHAPTER_LABELS[4]!);
  await pick(user, "Article", "Article 555");
  await pick(user, "Section", "555.4");
  await pick(user, "Section", "555.4(B)");
  await pick(user, "Section", "555.4(B)(2)");
}

export async function toGuidedEnd(user: User) {
  await openGuidedToc(user);
  await walkGuidedToc(user);
  await user.click(screen.getByRole("button", { name: FIXED.showFullPathButton }));
}

export const guidedDrill = guidedKeywordSectionWhyDrill;
