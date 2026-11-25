// Uses fictional fixtures only. Not real NEC content.
import { describe, expect, it } from "vitest";
import { guidedKeywordSectionWhyDrill } from "../../test/fixtures/guidedDrills";
import { openTimed, pick, renderApp, toBrokenResult, toGuidedEnd } from "../../test/support/appHarness";

// MU-D4. Validates: Requirements 3.1, 9.10
// Only the Guided screen shows the Strip.

const strip = () => document.querySelector(".bm-strip");

describe("MU-D4: no Strip on the other screens", () => {
  it("the Drill_Picker", () => {
    renderApp();
    expect(strip()).toBeNull();
  });

  it("the Timed drill screen", async () => {
    const { user } = renderApp();
    await openTimed(user);
    await pick(user, "Keyword", "Fictional gizmo wiring");
    expect(document.querySelector(".tr-rung")).not.toBeNull();
    expect(strip()).toBeNull();
  });

  it("the Timed result screen", async () => {
    const { user } = renderApp();
    await toBrokenResult(user);
    expect(document.querySelector(".tr-rung")).not.toBeNull();
    expect(strip()).toBeNull();
  });

  it("the Guided end screen", async () => {
    const { user } = renderApp({ drills: [guidedKeywordSectionWhyDrill] });
    await toGuidedEnd(user);
    expect(document.querySelector(".tr-rung")).not.toBeNull();
    expect(strip()).toBeNull();
  });
});
