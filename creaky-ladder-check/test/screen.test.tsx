import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import { DrillScreen } from "../src/ui/DrillScreen";
import { LADDER_DRILLS } from "../src/data/ladderDrills";
import { resetWrongPickLines } from "../src/logic/wrongPickLine";

function reduceMotion(reduced: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    onchange: null,
    dispatchEvent: () => false,
  }));
}

beforeEach(() => reduceMotion(true));
beforeEach(() => resetWrongPickLines());
afterEach(() => vi.unstubAllGlobals());

async function pickButton(user: ReturnType<typeof userEvent.setup>, name: string | RegExp) {
  await user.click(screen.getByRole("button", { name }));
}

describe("the first screen", () => {
  it("shows the heading, the sentence, the method name and one button for each drill", { timeout: 120000 }, () => {
    render(<App />);
    // Changed Dec 2026 (conflicts row 25): the h1 is the founder line, and the theme button is a button too.
    expect(screen.getByRole("heading", { level: 1, name: "Same skeleton. New rule book." })).toBeInTheDocument();
    expect(screen.getByText("Index Keyword Lookup")).toBeInTheDocument();
    const buttons = within(screen.getByRole("list", { name: "Drills" })).getAllByRole("button");
    expect(buttons.map((b) => b.textContent)).toEqual(LADDER_DRILLS.map((d) => d.def.label));
  });
});

describe("a drill", () => {
  it("shows no draft line on a checked drill, rejects a wrong pick, then lights the rung after five right picks", { timeout: 120000 }, async () => {
    const user = userEvent.setup();
    render(<App />);
    await pickButton(user, "Who checks the ladder");
    expect(screen.getByRole("heading", { level: 1, name: "Who checks the ladder" })).toBeInTheDocument();
    expect(screen.queryByText("Draft. The pack owner has not checked this drill yet.")).toBeNull();
    expect(document.querySelector(".tr-rung")).not.toBeNull();
    expect(document.querySelector(".bm-strip")).not.toBeNull();
    expect(document.querySelector(".book-map-slot")?.getAttribute("data-steps")).toBe("5");
    expect(screen.getByText("Hold")).toBeInTheDocument();

    // One wrong pick at the first contact changes nothing.
    await pickButton(user, "Scaffolds");
    expect(screen.getByRole("status")).toHaveTextContent("That is not it. Try again.");
    expect(document.querySelectorAll('[data-state="closed"]')).toHaveLength(0);

    await pickButton(user, "Ladders");
    expect(screen.getByRole("status")).toHaveTextContent("");
    expect(document.querySelectorAll('[data-state="closed"]')).toHaveLength(1);
    await pickButton(user, /^Inspection/);
    await pickButton(user, /^1926\.1053 Ladders/);
    await pickButton(user, "1926.1053(b)");
    expect(screen.queryByText("Clear")).toBeNull();
    await pickButton(user, "1926.1053(b)(15)");

    const result = screen.getByRole("region", { name: "Result" });
    for (const label of ["Answer", "Rule", "Hint", "Edition"]) {
      const term = within(result).getByText(label);
      expect(term.tagName).toBe("DT");
    }
    expect(within(result).getByText(/^A competent person\./)).toBeInTheDocument();
    expect(within(result).getByText("1926.1053(b)(15)")).toBeInTheDocument();
    expect(within(result).getByText("Think about who looks the ladder over before the crew trusts it.")).toBeInTheDocument();
    expect(within(result).getByText(/^Index words: Subject Index to Part 1926/)).toBeInTheDocument();
    const link = within(result).getByRole("link", { name: "Read the rule at osha.gov." });
    expect(link).toHaveAttribute("href", "https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.1053");
    expect(screen.getByText(/Clear/)).toBeInTheDocument();
    expect(document.querySelector(".tr-meter")?.textContent).toContain("Rule found");
    expect(document.querySelector(".tr-rung")?.getAttribute("data-lit")).toBe("true");
    expect(document.querySelectorAll(".bm-marker[data-lit='true']")).toHaveLength(5);
    expect(document.querySelector(".bm-strip")).not.toBeNull();

    await pickButton(user, "Back to drills");
    expect(screen.getByRole("heading", { level: 1, name: "Same skeleton. New rule book." })).toBeInTheDocument();
  });

  it("shows one playful line under the plain sentence, in a fixed rotation that runs across drills", async () => {
    const user = userEvent.setup();
    render(<App />);
    await pickButton(user, "Who checks the ladder");
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("");

    await pickButton(user, "Scaffolds");
    expect(status.textContent).toBe("That is not it. Try again. The ladder creaked. It does that.");
    expect(status.querySelector(".clc-wrong-extra")?.textContent).toBe("The ladder creaked. It does that.");

    await pickButton(user, "Ladders");
    expect(status.textContent).toBe("");
    expect(status.querySelector(".clc-wrong-extra")?.textContent).toBe("");

    await pickButton(user, "Back to drills");
    await pickButton(user, "A ladder with a defect");
    await pickButton(user, "Scaffolds");
    expect(screen.getByRole("status").textContent).toBe("That is not it. Try again. Loose rung. Tag it and pick another.");
    await pickButton(user, "Scaffolds");
    expect(screen.getByRole("status").textContent).toBe("That is not it. Try again. Creak. That rung is not the one.");
    await pickButton(user, "Scaffolds");
    expect(screen.getByRole("status").textContent).toBe("That is not it. Try again. The ladder creaked. It does that.");
  });

  it("can be clicked through for every drill", async () => {
    for (const drill of LADDER_DRILLS) {
      const user = userEvent.setup();
      const { unmount } = render(<App />);
      await pickButton(user, drill.def.label);
      const leg = drill.def.trails[0].legs[0]!;
      await pickButton(user, drill.def.trails[0].keyword);
      await pickButton(user, new RegExp(`^${leg[0]!.value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
      for (const step of leg.slice(1)) {
        await pickButton(user, new RegExp(`^${step.value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?! \\()`));
      }
      expect(screen.getByRole("region", { name: "Result" })).toHaveTextContent(drill.answer);
      expect(document.body.textContent).not.toMatch(/undefined|null|NaN/);
      unmount();
    }
  });

  it("draws the sweep from the ticker when motion is allowed", async () => {
    reduceMotion(false);
    const callbacks: Array<() => void> = [];
    const ticker = {
      setInterval: (cb: () => void) => {
        callbacks.push(cb);
        return () => {};
      },
    };
    const user = userEvent.setup();
    render(<App ticker={ticker} />);
    await pickButton(user, "A ladder with a defect");
    await pickButton(user, "Ladders");
    await pickButton(user, /^Defects and repairs/);
    await pickButton(user, /^1926\.1053 Ladders/);
    await pickButton(user, "1926.1053(b)");
    await pickButton(user, "1926.1053(b)(16)");
    expect(document.querySelector(".tr-rung")?.getAttribute("data-lit")).toBe("false");
    expect(screen.queryByText(/Clear/)).toBeNull();
    const { act } = await import("@testing-library/react");
    for (let i = 0; i < 20; i++) {
      act(() => callbacks.forEach((cb) => cb()));
    }
    expect(document.querySelector(".tr-rung")?.getAttribute("data-lit")).toBe("true");
    expect(screen.getByText(/Clear/)).toBeInTheDocument();
  });
});

describe("a drill the owner has not checked", () => {
  it("still shows the draft line", () => {
    render(<DrillScreen drill={{ ...LADDER_DRILLS[0], owner_checked: false }} onBack={() => {}} />);
    expect(screen.getByText("Draft. The pack owner has not checked this drill yet.")).toBeInTheDocument();
  });
});
