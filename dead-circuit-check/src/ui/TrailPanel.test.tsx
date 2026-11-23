import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { boxFillData } from "../data/boxFill.data";
import { conduitFillData } from "../data/conduitFill.data";
import { motorData } from "../data/motor.data";
import type { TrailSet } from "../data/types";
import type { AnyDataSet } from "../logic/filterCalculators";
import { FIXED } from "../copy/strings";
import { trailFor, trailRows } from "../logic/trailSets";
import { TrailPanel } from "./TrailPanel";

const CHECKED_ITEM = { value: 1, source: "test fixture", nfpa_checked: true };

const NO_RESULT = { kind: "box", result: { kind: "invalid", message: "" }, sweepId: null } as const;

// Placeholder wording only. No code-book text appears in these fixtures.
const BOTH: TrailSet = {
  index: {
    keyword: "alpha",
    legs: [[{ level: "index", value: "alpha entry" }, { level: "section", value: "1.2" }]],
  },
  toc: {
    keyword: "alpha",
    legs: [
      [
        { level: "chapter", value: "3" },
        { level: "article", value: "30" },
        { level: "section", value: "30.1" },
      ],
    ],
  },
};

const TOC_WITH_PART: TrailSet = {
  toc: {
    keyword: "bravo",
    legs: [
      [
        { level: "chapter", value: "4" },
        { level: "article", value: "40" },
        { level: "part", value: "II" },
        { level: "section", value: "40.5" },
      ],
    ],
  },
};

const TOC_ONLY: TrailSet = {
  toc: {
    keyword: "bravo",
    legs: [[{ level: "chapter", value: "4" }, { level: "section", value: "40.5" }]],
  },
};

function make(base: AnyDataSet, trails: TrailSet, confirmed: boolean): AnyDataSet {
  return {
    ...base,
    trails,
    hint: "hint text",
    citation: "see 000.1",
    founder_checked: confirmed,
    confirmedItem: CHECKED_ITEM,
  } as unknown as AnyDataSet;
}

function rowLevels(count: number): string[] {
  return Array.from(document.querySelectorAll("ol[data-rung] > li.tr-step"))
    .slice(0, count)
    .map((li) => li.querySelector("span")?.textContent ?? "");
}

describe("TrailPanel", () => {
  it.each([
    ["box", boxFillData],
    ["motor", motorData],
  ])("lists both Methods for %s with Index Keyword Lookup first and selected", (_n, base) => {
    render(<TrailPanel dataSet={make(base, BOTH, true)} buildMode="production" calc={NO_RESULT} />);
    const radios = screen.getAllByRole("radio");
    expect(radios.map((r) => r.textContent)).toEqual([
      expect.stringContaining(FIXED.methodIndex),
      expect.stringContaining(FIXED.methodToc),
    ]);
    expect(radios[0]!.getAttribute("aria-checked")).toBe("true");
    expect(radios[1]!.getAttribute("aria-checked")).toBe("false");
    expect(rowLevels(trailRows(trailFor(BOTH, "index")).length)).toEqual(["Keyword", "Index", "Section"]);
  });

  it("switches to Table of Contents Lookup rows when chosen", () => {
    render(<TrailPanel dataSet={make(boxFillData, BOTH, true)} buildMode="production" calc={NO_RESULT} />);
    fireEvent.click(screen.getAllByRole("radio")[1]!);
    expect(rowLevels(trailRows(trailFor(BOTH, "toc")).length)).toEqual(["Keyword", "Chapter", "Article", "Section"]);
  });

  it("offers Table of Contents Lookup alone for conduit", () => {
    render(<TrailPanel dataSet={make(conduitFillData, TOC_ONLY, true)} buildMode="production" calc={NO_RESULT} />);
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(1);
    expect(radios[0]!.textContent).toContain(FIXED.methodToc);
    expect(radios[0]!.getAttribute("aria-checked")).toBe("true");
  });

  it("shows a Part row only when the trail has a part step", () => {
    const { unmount } = render(
      <TrailPanel dataSet={make(conduitFillData, TOC_WITH_PART, true)} buildMode="production" calc={NO_RESULT} />,
    );
    expect(rowLevels(trailRows(trailFor(TOC_WITH_PART, "toc")).length)).toContain("Part");
    unmount();
    render(<TrailPanel dataSet={make(conduitFillData, TOC_ONLY, true)} buildMode="production" calc={NO_RESULT} />);
    expect(rowLevels(trailRows(trailFor(TOC_ONLY, "toc")).length)).not.toContain("Part");
  });

  it("shows the unconfirmed label only for a Draft in a non-production build", () => {
    const draft = make(boxFillData, BOTH, false);
    const confirmed = make(boxFillData, BOTH, true);
    for (const mode of ["development", "test"] as const) {
      const { unmount } = render(<TrailPanel dataSet={draft} buildMode={mode} calc={NO_RESULT} />);
      expect(screen.getByTestId("unconfirmed-trail").textContent).toBe(FIXED.unconfirmedTrail);
      unmount();
    }
    render(<TrailPanel dataSet={draft} buildMode="production" calc={NO_RESULT} />);
    expect(screen.queryByTestId("unconfirmed-trail")).toBeNull();
  });

  it("hides the unconfirmed label for a confirmed Data_Set in any build", () => {
    const confirmed = make(boxFillData, BOTH, true);
    for (const mode of ["development", "test", "production"] as const) {
      const { unmount } = render(<TrailPanel dataSet={confirmed} buildMode={mode} calc={NO_RESULT} />);
      expect(screen.queryByTestId("unconfirmed-trail")).toBeNull();
      unmount();
    }
  });

  it("shows only the data set's own hint and citation, with no quotation block", () => {
    const { container } = render(
      <TrailPanel dataSet={make(boxFillData, BOTH, true)} buildMode="production" calc={NO_RESULT} />,
    );
    expect(screen.getByTestId("trail-hint").textContent).toBe("hint text");
    expect(screen.getByTestId("trail-citation").textContent).toBe("see 000.1");
    expect(container.querySelector("blockquote, q")).toBeNull();
  });

  it("names no Method by a step count", () => {
    const { container } = render(
      <TrailPanel dataSet={make(boxFillData, BOTH, true)} buildMode="production" calc={NO_RESULT} />,
    );
    expect(container.textContent).not.toMatch(/\b(\d+|three|four|five)[- ]steps?\b/i);
  });
});
