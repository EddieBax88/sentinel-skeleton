// Uses fictional fixtures only. Not real NEC content.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { guidedKeywordSectionWhyDrill } from "../../test/fixtures/guidedDrills";
import { CHAPTER_LABELS } from "../logic/chapters";
import { APP_ROOT } from "../../test/support/files";
import { openGuidedToc, pick, renderApp } from "../../test/support/appHarness";
import { countingClock } from "../../test/support/resultHarness";
import { FIXED, PROSE } from "../copy/strings";

// MU-D1 and MU-D2. Validates: Requirements 2.5, 2.6, 2.8, 3.3, 5.5, 9.1, 9.2, 9.3, 9.6
// The Strip on the Guided screen: below the rung, the markers equal the rung contacts, lit with the rung.

const drill = guidedKeywordSectionWhyDrill;

const rung = () => document.querySelector<HTMLElement>(".tr-rung")!;
const slot = () => document.querySelector<HTMLElement>(".book-map-slot")!;
const contacts = () =>
  [...document.querySelectorAll<HTMLElement>("ol[data-rung] > li.tr-step")].map((li) => {
    const second = li.children[1] as HTMLElement;
    return {
      label: li.firstElementChild!.textContent,
      value: second.classList.contains("tr-badge") ? undefined : (second.textContent ?? undefined),
      closed: li.querySelector("svg.tr-contact")!.getAttribute("data-shape") === "closed",
    };
  });
const markers = () =>
  [...document.querySelectorAll<HTMLElement>(".bm-marker")].map((m) => ({
    label: m.querySelector(".bm-marker-label")!.textContent,
    value: m.querySelector(".bm-marker-value")?.textContent ?? undefined,
    closed: m.getAttribute("data-lit") === "true",
  }));

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("MU-D1: the Strip on the Guided screen", () => {
  it("sits directly below the rung with the same contact count, and shows the two strings on its top row", async () => {
    const { user } = renderApp({ drills: [drill] });
    await openGuidedToc(user);
    expect(rung().nextElementSibling).toBe(slot());
    expect(slot().getAttribute("data-steps")).toBe(rung().getAttribute("data-steps"));
    const head = slot().querySelector(".bm-head")!;
    expect(head.querySelector(".bm-label")!.textContent).toBe(FIXED.bookMapLabel);
    expect(head.querySelector(".bm-note")!.textContent).toBe(PROSE.bookMapNote);
  });

  it("gives an unlit marker with no value for the awaiting contact, and none for a click not reached", async () => {
    const { user } = renderApp({ drills: [drill] });
    await openGuidedToc(user);
    expect(markers()).toEqual(contacts());
    const last = markers().at(-1)!;
    expect(last.closed).toBe(false);
    expect(last.value).toBeUndefined();
    expect(markers().filter((m) => !m.closed)).toEqual([last]);
  });

  it("lights each right pick's marker in the same render in which its contact closes", async () => {
    const { user } = renderApp({ drills: [drill] });
    await openGuidedToc(user);
    const steps: Array<[string, string]> = [
      ["Keyword", "Fictional gadgets"],
      ["Chapter", CHAPTER_LABELS[4]!],
      ["Article", "Article 555"],
    ];
    for (const [group, name] of steps) {
      await pick(user, group, name);
      expect(markers()).toEqual(contacts());
      expect(markers().filter((m) => m.closed).map((m) => m.value)).toEqual(contacts().filter((c) => c.closed).map((c) => c.value));
      expect(slot().getAttribute("data-steps")).toBe(rung().getAttribute("data-steps"));
    }
  });

  it("changes no marker on a wrong pick", async () => {
    const { user } = renderApp({ drills: [drill] });
    await openGuidedToc(user);
    const before = slot().innerHTML;
    const group = screen.getByRole("group", { name: "Keyword" });
    const wrong = within(group)
      .getAllByRole("button")
      .find((b) => !(b.textContent ?? "").includes("Fictional gadgets"))!;
    await user.click(wrong);
    expect(within(screen.getByRole("main")).getByRole("status").textContent).toContain(FIXED.verdictIncorrect);
    expect(slot().innerHTML).toBe(before);
  });

  it("reads only --rung-* names that index.css sets", () => {
    const bookCss = readFileSync(join(APP_ROOT, "..", "packages", "book-map", "src", "book-map.css"), "utf8");
    const indexCss = readFileSync(join(APP_ROOT, "src", "styles", "index.css"), "utf8");
    const names = [...new Set([...bookCss.matchAll(/var\((--rung-[a-z-]+)\)/g)].map((m) => m[1]!))];
    expect(names.length).toBeGreaterThan(0);
    for (const n of names) expect(indexCss).toMatch(new RegExp(`${n}:\\s*var\\(--(?:color|font)-[a-z-]+\\);`));
  });
});

describe("MU-D2: no second timer, and reduced motion", () => {
  it("starts no interval across a Guided run with the Strip", async () => {
    const clock = countingClock();
    const { user } = renderApp({ drills: [drill], clock });
    await openGuidedToc(user);
    await pick(user, "Keyword", "Fictional gadgets");
    await pick(user, "Chapter", CHAPTER_LABELS[4]!);
    expect(document.querySelector(".bm-strip")).not.toBeNull();
    expect(clock.started).toEqual([]);
    expect(clock.active()).toBe(0);
  });

  it("shows the same markers at first render with reduced motion on", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("reduce"),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }));
    const { user } = renderApp({ drills: [drill] });
    await openGuidedToc(user);
    await pick(user, "Keyword", "Fictional gadgets");
    expect(markers()).toEqual(contacts());
    expect(markers()[0]!.closed).toBe(true);
  });
});
