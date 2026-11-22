// Uses fictional fixtures only. Not real NEC content.
// Requirement 10 criterion 11 and Requirement 9 criterion 8 (trail-rung spec): where intervals start.
import { act, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { guidedKeywordSectionWhyDrill } from "../../test/fixtures/guidedDrills";
import { openGuidedToc, renderApp, walkGuidedToc } from "../../test/support/appHarness";
import { countingClock } from "../../test/support/resultHarness";
import { FIXED } from "../copy/strings";

describe("MU-D14: intervals on the Guided screens", () => {
  it("the Guided end screen starts exactly the sweep interval and cancels it", async () => {
    const clock = countingClock();
    const { user } = renderApp({ drills: [guidedKeywordSectionWhyDrill], clock });
    await openGuidedToc(user);
    await walkGuidedToc(user);
    // The whole Guided run starts no interval.
    expect(clock.started).toEqual([]);
    expect(clock.active()).toBe(0);
    await user.click(screen.getByRole("button", { name: FIXED.showFullPathButton }));
    expect(clock.started).toEqual([150]);
    expect(clock.active()).toBe(1);
    act(() => clock.advance(150 * 10));
    expect(clock.started).toEqual([150]);
    expect(clock.active()).toBe(0);
  });

  it("the Guided end screen cancels the interval when the user leaves early", async () => {
    const clock = countingClock();
    const { user } = renderApp({ drills: [guidedKeywordSectionWhyDrill], clock });
    await openGuidedToc(user);
    await walkGuidedToc(user);
    await user.click(screen.getByRole("button", { name: FIXED.showFullPathButton }));
    act(() => clock.advance(150 * 2));
    expect(clock.active()).toBe(1);
    await user.click(screen.getByRole("button", { name: FIXED.backButton }));
    expect(clock.active()).toBe(0);
  });
});
