// Uses fictional fixtures only. Not real NEC content.
import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { articleWithPartsDrill } from "../../test/fixtures/fixtureDrills";
import { tryDrill } from "../../test/fixtures/tryDrill";
import { renderApp } from "../../test/support/appHarness";
import { FIXED, PROSE } from "../copy/strings";

// MU-D7. Validates: Requirements 3.12, 4.1, 4.2, 4.3, 4.4, 4.5, 9.7
// The first screen: the order of the Drill_Picker, and the "Try a Guided drill" button.

function countingStorage() {
  const data = new Map<string, string>();
  return {
    getItem: vi.fn((k: string) => data.get(k) ?? null),
    setItem: vi.fn((k: string, v: string) => void data.set(k, v)),
  };
}

const section = () => screen.getByRole("region", { name: FIXED.pickerHeading });
const tryButton = () => screen.queryByRole("button", { name: FIXED.tryGuidedButton });

describe("MU-D7: the Drill_Picker with the Try_Drill", () => {
  it("shows the parts in the founder's order", () => {
    renderApp({ drills: [tryDrill, articleWithPartsDrill] });
    const kids = [...section().children];
    expect(kids.slice(0, 3).map((c) => [c.tagName, c.textContent])).toEqual([
      ["P", PROSE.pickerBenefit],
      ["P", PROSE.pickerNecNote],
      ["BUTTON", FIXED.tryGuidedButton],
    ]);
    expect(kids[3]!.tagName).toBe("LABEL");
    expect(kids[3]!.textContent).toContain(FIXED.spanishBookTerms);
    expect(kids.slice(4, 7).map((c) => c.textContent)).toEqual([PROSE.spanishWordingNote, PROSE.spanishEditionNote, PROSE.spanishScopeNote]);
    expect(kids[7]!.tagName).toBe("UL");
  });

  it("is one native primary button with a 44 pixel target and its text as its name", () => {
    renderApp({ drills: [tryDrill] });
    const b = tryButton()!;
    expect(b.tagName).toBe("BUTTON");
    expect(b.getAttribute("type")).toBe("button");
    const classes = b.className.split(/\s+/);
    for (const c of ["bg-primary", "text-night", "min-h-[44px]", "min-w-[44px]"]) expect(classes).toContain(c);
    const primaries = [...section().querySelectorAll("button")].filter((x) => x.className.split(/\s+/).includes("bg-primary"));
    expect(primaries).toEqual([b]);
  });

  it.each(["click", "Enter", "Space"])("opens the Guided screen of the Try_Drill with Index Keyword Lookup on %s, writing nothing", async (how) => {
    const storage = countingStorage();
    const { user } = renderApp({ drills: [tryDrill, articleWithPartsDrill], storage });
    const b = tryButton()!;
    if (how === "click") await user.click(b);
    else {
      b.focus();
      await user.keyboard(how === "Enter" ? "{Enter}" : " ");
    }
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(tryDrill.def.label);
    expect(screen.getByRole("radio", { name: new RegExp(FIXED.methodIndex) })).toHaveAttribute("aria-checked", "true");
    expect(document.querySelector(".bm-strip")).not.toBeNull();
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("shows no Book map and no svg on the picker", () => {
    renderApp({ drills: [tryDrill] });
    expect(document.querySelector(".bm-strip")).toBeNull();
    expect(section().querySelectorAll("svg")).toHaveLength(0);
  });
});

describe("MU-D7: the Drill_Picker without the Try_Drill", () => {
  it("shows no button, and the rest in the same order", () => {
    renderApp({ drills: [articleWithPartsDrill] });
    expect(tryButton()).toBeNull();
    const kids = [...section().children];
    expect(kids.slice(0, 3).map((c) => c.tagName)).toEqual(["P", "P", "LABEL"]);
  });

  it("shows no button for an empty list", () => {
    renderApp({ drills: [] });
    expect(tryButton()).toBeNull();
    expect(within(section()).queryAllByRole("button")).toHaveLength(0);
  });
});
