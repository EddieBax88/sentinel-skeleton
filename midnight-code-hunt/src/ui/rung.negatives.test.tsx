// Uses fictional fixtures only. Not real NEC content.
// Requirement 3 criterion 9 (trail-rung spec): "at step" and "Fix step" belong to the Timed result only.
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  openGuidedToc,
  openTimed,
  pick,
  renderApp,
  toBrokenResult,
  toGuidedEnd,
} from "../../test/support/appHarness";
import { guidedKeywordSectionWhyDrill } from "../../test/fixtures/guidedDrills";

const WORDS = /\bat step\b|\bFix step\b/i;
const page = () => document.body.textContent ?? "";

describe("MU-D19: the step words appear on the Timed result only", () => {
  it("are present on a broken Timed result", async () => {
    const { user } = renderApp();
    await toBrokenResult(user);
    expect(page()).toMatch(/at step 3/);
    expect(screen.getByText(/^Fix step 3/)).toBeInTheDocument();
  });

  it("are absent on the picker", () => {
    renderApp();
    expect(page()).not.toMatch(WORDS);
  });

  it("are absent on the Timed drill screen, before and after picks", async () => {
    const { user } = renderApp();
    await openTimed(user);
    expect(page()).not.toMatch(WORDS);
    await pick(user, "Keyword", "Fictional gizmo wiring");
    await pick(user, "Chapter", "Ch 4 Use: equipment");
    expect(page()).not.toMatch(WORDS);
  });

  it("are absent on the Guided drill screen, with a right pick and a wrong pick", async () => {
    const { user } = renderApp({ drills: [guidedKeywordSectionWhyDrill] });
    await openGuidedToc(user);
    expect(page()).not.toMatch(WORDS);
    await pick(user, "Keyword", "Fictional gadgets");
    expect(page()).not.toMatch(WORDS);
    // The first Chapter option is a wrong one for this drill.
    const chapters = screen.getAllByRole("group", { name: "Chapter" }).at(-1)!;
    await user.click(within(chapters).getAllByRole("button")[0]!);
    expect(page()).not.toMatch(WORDS);
  });

  it("are absent on the Guided end screen", async () => {
    const { user } = renderApp({ drills: [guidedKeywordSectionWhyDrill] });
    await toGuidedEnd(user);
    expect(page()).not.toMatch(WORDS);
  });
});
