import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fictionalBoxFill } from "../../test/fixtures/fictionalBoxFill";
import { FIXED, PROSE, SENTINEL_URL } from "../copy/strings";
import { buildBoxFill } from "../logic/calc/boxFill";
import { createCalcRegistry, type CalculatorEntry } from "../logic/registry";
import { LiveCalculator } from "./LiveCalculator";
import { clearInputs } from "../../test/support/clearInputs";

const registry = createCalcRegistry([
  {
    plugin: buildBoxFill(fictionalBoxFill) as CalculatorEntry["plugin"],
    dataSet: fictionalBoxFill,
  },
]);

function renderLive() {
  return render(
    <LiveCalculator registry={registry} calcId={fictionalBoxFill.calcId} buildMode="test" />,
  );
}

const WIRE_1 = /^Conductors, Fixture wire 1/;
const WIRE_4 = /^Conductors, Fixture wire 4/;

const applyPreset = () => fireEvent.click(screen.getByRole("button", { name: /Fixture preset/ }));
const numberOf = (name: string) =>
  Array.from(screen.getByTestId("live-numbers").querySelectorAll("dt"))
    .find((dt) => dt.textContent === name)
    ?.nextElementSibling?.textContent;

afterEach(() => vi.restoreAllMocks());

describe("LiveCalculator", () => {
  it("fills every input when a Preset is applied", () => {
    renderLive();
    applyPreset();
    expect((screen.getByLabelText(/^Box/) as HTMLSelectElement).value).toBe("fixture-box-a");
    expect((screen.getByLabelText(/^Clamps/) as HTMLSelectElement).value).toBe("none");
    expect((screen.getByLabelText(WIRE_1) as HTMLInputElement).value).toBe("2");
    expect((screen.getByLabelText(/^Devices, Fixture wire 1/) as HTMLInputElement).value).toBe("1");
    expect((screen.getByLabelText(/^Equipment grounds, Fixture wire 1/) as HTMLInputElement).value).toBe("1");
    // Inputs the Preset does not name are filled with zero.
    expect((screen.getByLabelText(WIRE_4) as HTMLInputElement).value).toBe("0");
  });

  it("updates the result in the same event as an input change", () => {
    renderLive();
    applyPreset();
    expect(numberOf("Volume needed")).toBe("5 cu in.");
    fireEvent.change(screen.getByLabelText(WIRE_1), { target: { value: "3" } });
    expect(numberOf("Volume needed")).toBe("6 cu in.");
  });

  it("states the over-limit result in words, not color alone", () => {
    renderLive();
    applyPreset();
    expect(screen.getByTestId("live-status-fill").textContent).toContain(FIXED.statusWithinLimit);
    fireEvent.change(screen.getByLabelText(WIRE_4), { target: { value: "3" } });
    const status = screen.getByTestId("live-status-fill");
    expect(status.getAttribute("data-state")).toBe("over");
    expect(status.textContent).toContain(FIXED.statusOverLimit);
  });

  it("shows the Sentinel link with its href only once there is a result", () => {
    renderLive();
    clearInputs();
    expect(screen.queryByTestId("sentinel-link")).toBeNull();
    applyPreset();
    const link = screen.getByTestId("sentinel-link");
    expect(link.getAttribute("href")).toBe(SENTINEL_URL);
    expect(link.textContent).toBe(FIXED.sentinelLinkText);
  });

  it("shows the Trail panel and the study-aid line", () => {
    renderLive();
    expect(document.querySelectorAll("ol[data-rung] > li.tr-step").length).toBeGreaterThan(0);
    expect(screen.getByTestId("trail-hint").textContent).toBe(fictionalBoxFill.hint);
    expect(screen.getByTestId("study-aid-line").textContent).toBe(PROSE.studyAidLine);
  });

  it("writes nothing to localStorage", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    renderLive();
    applyPreset();
    fireEvent.change(screen.getByLabelText(WIRE_1), { target: { value: "4" } });
    fireEvent.change(screen.getByLabelText(WIRE_1), { target: { value: "-1" } });
    expect(setItem).not.toHaveBeenCalled();
    expect(window.localStorage.length).toBe(0);
  });

  it("shows an invalid input's message beside it and hides the stale result", () => {
    renderLive();
    applyPreset();
    expect(screen.getByTestId("live-numbers")).toBeTruthy();
    fireEvent.change(screen.getByLabelText(WIRE_1), { target: { value: "-1" } });
    const input = screen.getByLabelText(WIRE_1);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    const ids = (input.getAttribute("aria-describedby") ?? "").split(" ");
    const message = ids.map((id) => document.getElementById(id)).find((el) => el?.textContent?.includes("Conductors, Fixture wire 1"));
    expect(message).toBeTruthy();
    expect(screen.queryByTestId("live-numbers")).toBeNull();
    expect(screen.queryByTestId("live-status")).toBeNull();
    expect(screen.queryByTestId("sentinel-link")).toBeNull();
  });
});
