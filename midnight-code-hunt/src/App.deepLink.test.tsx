// Uses fictional fixtures only. Not real NEC content.
// DL-2: the drill link opens one drill's Guided screen (founder change of Dec 1, 2026, job W1).
import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { articleWithPartsDrill } from "../test/fixtures/fixtureDrills";
import { tryDrill } from "../test/fixtures/tryDrill";
import { renderApp } from "../test/support/appHarness";
import { FIXED, PROSE } from "./copy/strings";

afterEach(() => {
  window.history.replaceState(null, "", "/");
});

const drills = [tryDrill, articleWithPartsDrill];
const h1 = () => document.querySelector("h1")!.textContent;

describe("DL-2: ?drill=<id>", () => {
  it.each(drills)("opens the Guided screen of $def.id, and Back shows the picker", async (drill) => {
    window.history.replaceState(null, "", `/?drill=${drill.def.id}`);
    const { user } = renderApp({ drills });
    expect(h1()).toBe(drill.def.label);
    expect(screen.getByText(drill.question)).toBeInTheDocument();
    expect(screen.getByRole("radiogroup", { name: "Method" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: FIXED.stepKeyword })).toBeInTheDocument();
    expect(document.querySelector("[data-testid='ghost-note']")!.textContent).toBe(PROSE.tipKeyword);
    expect(screen.queryByText(FIXED.timerLabel)).toBeNull();
    expect(screen.queryByRole("button", { name: FIXED.checkButton })).toBeNull();
    await user.click(screen.getByRole("button", { name: FIXED.backButton }));
    expect(h1()).toBe(FIXED.heroHeading);
  });

  it.each([
    ["/"],
    ["/?drill="],
    ["/?drill=not-a-drill"],
    [`/?drill=${tryDrill.def.id.toUpperCase()}`],
    [`/?drills=${tryDrill.def.id}`],
  ])("%s opens the Drill_Picker", (url) => {
    window.history.replaceState(null, "", url);
    renderApp({ drills });
    expect(h1()).toBe(FIXED.heroHeading);
  });
});
