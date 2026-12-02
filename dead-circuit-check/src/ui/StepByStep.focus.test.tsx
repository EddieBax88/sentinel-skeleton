// Uses the fictional conduit fixture only. No NEC values.
// Validates: Requirements 13.13, 13.14, 13.18, 17.5, 17.6, 17.7, 21.4
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fictionalConduit } from "../../test/fixtures/fictionalConduit";
import { buildConduitFill, toFields } from "../logic/calc/conduitFill";
import { createCalcRegistry } from "../logic/registry";
import { resetWrongPickLines } from "../logic/wrongPickLine";
import { Shell } from "./Shell";
import { StepByStep } from "./StepByStep";
import { ThemeProvider } from "./ThemeProvider";

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

beforeEach(() => {
  resetWrongPickLines();
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }),
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const registry = createCalcRegistry([
  { plugin: buildConduitFill(fictionalConduit), dataSet: fictionalConduit },
]);

// Fixture: 3 of wire 1 in tube 2. Total area is 3. Tube 1 holds 3, so it is the smallest that fits.
const presetFields = toFields({ conduit: "fixture-tube-2", counts: { "fixture-wire-1": 3 } });

function setup(onBackToLive: () => void = () => {}) {
  return render(
    <ThemeProvider>
      <Shell title="Dead Circuit Check">
        <StepByStep
          registry={registry}
          calcId={fictionalConduit.calcId}
          presetId="fixture-preset"
          presetFields={presetFields}
          onBackToLive={onBackToLive}
        />
      </Shell>
    </ThemeProvider>,
  );
}

const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const stageHeading = (name: string) => screen.getByRole("heading", { level: 2, name });
const liveRegion = () => document.querySelector('[aria-live="polite"]') as HTMLElement;
const body = () => screen.getByTestId("step-by-step");

function finishFindRule() {
  click("Fixture tubes");
  click("Chapter 6 Fixture Chapter");
  click("Article 6601 Fixture Article");
  click("6601.2 Fixture heading");
}
function finishLookUp() {
  click("Fixture wire 1");
  click("Fixture tube 2");
}
function finishDoMath() {
  fireEvent.change(screen.getByLabelText("Fixture total area"), { target: { value: "3" } });
  click("Check");
}

describe("Stage heading focus", () => {
  it("focuses the first Stage heading, then each new Stage heading, then the end heading", async () => {
    setup();
    expect(stageHeading("Find the rule")).toHaveFocus();

    finishFindRule();
    expect(stageHeading("Look up the value")).toHaveFocus();

    finishLookUp();
    expect(stageHeading("Do the math")).toHaveFocus();

    finishDoMath();
    expect(stageHeading("Pick the size")).toHaveFocus();

    click("Fixture tube 1");
    const end = screen.getByRole("heading", { level: 2, name: "Your path" });
    await waitFor(() => expect(end).toHaveFocus(), { timeout: 100 });
  });
});

describe("Verdict announcements", () => {
  it("starts with an empty live region and has exactly one", () => {
    setup();
    expect(document.querySelectorAll("[aria-live]")).toHaveLength(1);
    expect(liveRegion().textContent).toBe("");
  });

  it("announces a wrong pick within 1 second", async () => {
    setup();
    click("Fixture pipes");
    await waitFor(() => expect(liveRegion().textContent).toBe("That is not it. Try again. Still dead. The meter did not twitch."), {
      timeout: 1000,
    });
  });

  it("announces a correct pick within 1 second", async () => {
    setup();
    click("Fixture tubes");
    await waitFor(() => expect(liveRegion().textContent).toBe("Correct."), { timeout: 1000 });
  });

  it("announces a number that cannot be read as rejected", async () => {
    setup();
    finishFindRule();
    finishLookUp();
    fireEvent.change(screen.getByLabelText("Fixture total area"), { target: { value: "abc" } });
    click("Check");
    await waitFor(() => expect(liveRegion().textContent).not.toBe(""), { timeout: 1000 });
    expect(liveRegion().textContent).toBe(screen.getByTestId("number-error").textContent);
  });
});

describe("No timer, countdown, best time, or storage", () => {
  it("shows no timer text and writes no storage through the whole run", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    setup();
    const forbidden = /timer|countdown|best time|stopwatch|time left|seconds/i;
    const check = () => expect(body().textContent ?? "").not.toMatch(forbidden);

    check();
    click("Fixture pipes");
    check();
    finishFindRule();
    check();
    finishLookUp();
    check();
    finishDoMath();
    check();
    click("Fixture tube 1");
    check();

    // Only the theme choice is saved since Dec 2026 (the ThemeProvider saves it on mount); nothing about the run is.
    for (const call of setItem.mock.calls) expect(call[0]).toBe("sentinel-theme");
    expect(window.localStorage.length).toBeLessThanOrEqual(1);
    expect(window.sessionStorage.length).toBe(0);
    expect(screen.queryByRole("timer")).toBeNull();
  });
});

describe("Leaving", () => {
  it("calls the back handler and drops picks that were not accepted", () => {
    const back = vi.fn();
    setup(back);
    click("Fixture tubes");
    expect(screen.getByTestId("stage-verdict").textContent).toBe("Correct.");
    // Still in Find the rule, with Chapter open. Its Keyword pick is not accepted yet.
    expect(screen.queryByRole("button", { name: "Fixture tubes" })).toBeNull();

    fireEvent.click(screen.getByTestId("step-leave"));
    expect(back).toHaveBeenCalledTimes(1);

    // The open Stage starts over at the Keyword pick, with no verdict left.
    expect(screen.getByRole("button", { name: "Fixture tubes" })).toBeTruthy();
    expect(screen.queryByTestId("stage-verdict")).toBeNull();
  });

  it("keeps Stages that were already accepted", () => {
    setup(() => {});
    finishFindRule();
    click("Fixture wire 1");
    fireEvent.click(screen.getByTestId("step-leave"));
    const marks = screen.getAllByTestId("stage-progress").map((li) => li.getAttribute("data-status"));
    expect(marks[0]).toBe("accepted");
    expect(stageHeading("Look up the value")).toBeTruthy();
    // The pick made inside the open Stage is gone, so wire 1 is offered again.
    expect(screen.getByRole("button", { name: "Fixture wire 1" })).toBeTruthy();
  });
});

describe("No Stage number or progress count", () => {
  it("shows Stage names without ordinals or counts on every screen", () => {
    setup();
    const countText = /\b(stage|step)\s*\d|\b\d+\s*(of|\/|out of)\s*\d+\b|\bfirst stage\b|\b(one|two|three|four)\s+(of|stages)\b/i;
    const check = () => {
      expect(body().textContent ?? "").not.toMatch(countText);
      for (const li of within(body()).getAllByTestId("stage-progress")) {
        expect(li.textContent ?? "").not.toMatch(/\d/);
      }
      for (const h of within(body()).getAllByRole("heading")) {
        expect(h.textContent ?? "").not.toMatch(/\d/);
      }
    };
    check();
    finishFindRule();
    check();
    finishLookUp();
    check();
    finishDoMath();
    check();
    click("Fixture tube 1");
    expect(body().textContent ?? "").not.toMatch(countText);
  });
});
