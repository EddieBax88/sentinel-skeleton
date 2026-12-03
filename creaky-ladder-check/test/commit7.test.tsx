// Master polish, Commit 7 (Dec 2, 2026): the safety labels on the pack's rung.
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import { FIXED } from "../src/copy/strings";
import { firstCheckedDrill, rightPicks } from "../src/logic/pack";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** Reduced motion draws the first screen's rung lit and still, so no sweep has to be waited for. */
function reducedMotion() {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: true,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    onchange: null,
    dispatchEvent: () => false,
  }));
}

const NEW = {
  railOneTag: "Q",
  railTwoTag: "A",
  stateClosed: "Found",
  stateOpen: "Not yet",
  stateFault: "Wrong pick",
  stateNoPower: "Waiting",
  meterOpenReading: "Hold",
  meterLitReading: "Clear",
  meterLitWord: "Rule found",
} as const;
const OLD = ["L1", "L2", "Closed", "Open", "Open - fault", "No power", "0 V", "120 V", "Energized"];

/** The words the rung draws as its own labels, read from the label elements and not from a drill's picks. */
function rungLabels(container: HTMLElement): string[] {
  const rung = container.querySelector(".tr-rung")!;
  const out: string[] = [];
  for (const sel of [".tr-rail", ".tr-badge", ".tr-light-label", ".tr-light-word", ".tr-meter"]) {
    for (const el of rung.querySelectorAll(sel)) out.push(el.textContent ?? "");
  }
  return out;
}

describe("the nine safety labels", () => {
  it("hold the founder's values, and the three kept values stay", () => {
    for (const [key, value] of Object.entries(NEW)) expect(FIXED[key as keyof typeof FIXED], key).toBe(value);
    expect(FIXED.lightLabel).toBe("Answer");
    expect(FIXED.lightUnlitWord).toBe("Not reached");
    expect([FIXED.contactKeyword, FIXED.contactIndex, FIXED.contactSection]).toEqual(["Keyword", "Index", "Section"]);
  });

  it("show on the first screen's lit rung, and none of the old words is a label there", () => {
    reducedMotion();
    const { container } = render(<App />);
    const rung = container.querySelector(".tr-rung")!;
    const rails = [...rung.querySelectorAll(".tr-rail")].map((e) => e.textContent);
    expect(rails.join("")).toContain("Q");
    expect(rails.join("")).toContain("A");
    expect(rung.querySelector(".tr-meter")!.textContent).toContain("Clear");
    expect(rung.querySelector(".tr-meter")!.textContent).toContain("Rule found");
    const badges = [...rung.querySelectorAll(".tr-badge")].map((e) => e.textContent ?? "");
    expect(badges.length).toBeGreaterThan(0);
    for (const b of badges) expect(b).toContain("Found");
    const labels = rungLabels(container).join(" | ");
    for (const old of OLD) expect(labels.split(/\s*\|\s*/).some((l) => l.trim() === old), old).toBe(false);
  });

  it("show on a drill, unlit and then lit, and none of the old words is a label there", { timeout: 120000 }, async () => {
    reducedMotion();
    const user = userEvent.setup();
    const { container } = render(<App />);
    const drill = firstCheckedDrill()!;
    await user.click(screen.getByRole("button", { name: drill.def.label }));
    const rung = () => container.querySelector(".tr-rung")!;
    expect(rung().querySelector(".tr-meter")!.textContent).toBe("Hold");
    expect(rung().querySelector(".tr-light-word")!.textContent).toBe("Not reached");
    expect(rung().querySelector(".tr-light-label")!.textContent).toBe("Answer");
    const badgeText = () => [...rung().querySelectorAll(".tr-badge")].map((e) => e.textContent ?? "").join(" ");
    expect(badgeText()).toContain("Not yet");
    for (const old of ["Closed", "Open", "No power"]) expect(badgeText(), old).not.toMatch(new RegExp(`(^|\\s)${old}(\\s|$)`));
    expect([...rung().querySelectorAll(".tr-rail")].map((e) => e.textContent).join("")).toMatch(/Q[\s\S]*A|A[\s\S]*Q/);

    const rights = rightPicks(drill);
    const press = async (value: string) => {
      const b = [...container.querySelectorAll<HTMLButtonElement>(".clc-row button")].find((x) => x.textContent!.startsWith(value))!;
      await user.click(b);
    };
    // A wrong pick at the first contact changes no label; one right pick turns the first contact to Found.
    await press(rights[0]!);
    expect(badgeText()).toContain("Found");
    for (const v of rights.slice(1)) await press(v);
    await screen.findByRole("region", { name: "Result" });
    expect(rung().getAttribute("data-lit")).toBe("true");
    expect(rung().querySelector(".tr-meter")!.textContent).toContain("Clear");
    expect(rung().querySelector(".tr-meter")!.textContent).toContain("Rule found");
    expect(badgeText()).not.toContain("Not yet");
  });
});
