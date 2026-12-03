// Uses fictional fixtures only. Not real NEC content.
// Requirement 5 criteria 3, 6, 9 (trail-rung spec): the class contract on every rung screen.
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { articleWithPartsDrill } from "../../test/fixtures/fixtureDrills";
import { guidedKeywordSectionWhyDrill } from "../../test/fixtures/guidedDrills";
import {
  openGuidedToc,
  openTimed,
  pick,
  renderApp,
  toBrokenResult,
  toGuidedEnd,
} from "../../test/support/appHarness";

const SCREENS = [
  {
    name: "the Timed result",
    go: async () => {
      const app = renderApp();
      await toBrokenResult(app.user);
      return app;
    },
  },
  {
    name: "the Guided end screen",
    go: async () => {
      const app = renderApp({ drills: [guidedKeywordSectionWhyDrill] });
      await toGuidedEnd(app.user);
      return app;
    },
  },
  {
    name: "the Timed drill screen",
    go: async () => {
      const app = renderApp();
      await openTimed(app.user);
      await pick(app.user, "Keyword", "Fictional gizmo wiring");
      return app;
    },
  },
  {
    name: "the Guided drill screen",
    go: async () => {
      const app = renderApp({ drills: [guidedKeywordSectionWhyDrill] });
      await openGuidedToc(app.user);
      return app;
    },
  },
] as const;

const TOO_WIDE = /(^|\s)w-(screen|\[\d+px\])|(^|\s)min-w-(\[(?:3[3-9]|[4-9]\d\d|\d{3,})px\]|screen|full)/;
const SCROLL_X = /(^|\s)overflow-x-(scroll|auto)(\s|$)/;

function checkScreen() {
  expect(document.querySelector(".tr-rung")).not.toBeNull();
  const section = screen.getAllByRole("region").at(-1)!;
  expect(section.className.split(/\s+/)).toContain("flex-col");
  // The pill's links (a.gv-app) get their 44 px height from the shared stylesheet (.gv-app, min-height).
  const targets = [...document.querySelectorAll("button, a[href]:not(.gv-app), input")].filter((el) => el.closest("label") === null);
  expect(targets.length).toBeGreaterThan(0);
  for (const el of targets) {
    const classes = el.className.split(/\s+/);
    expect(classes, el.textContent).toContain("min-h-[44px]");
    expect(classes, el.textContent).toContain("min-w-[44px]");
  }
  for (const el of [...document.querySelectorAll("[class]")]) {
    const classes = ` ${el.getAttribute("class")} `;
    expect(classes, el.tagName).not.toMatch(TOO_WIDE);
    expect(classes, el.tagName).not.toMatch(SCROLL_X);
  }
}

describe.each(SCREENS)("MU-D15: class contract on $name", ({ go }) => {
  it("keeps the stacking, the 44 pixel targets, and no wide or scrolling rule", async () => {
    const app = await go();
    checkScreen();
    app.unmount();
  });
});
