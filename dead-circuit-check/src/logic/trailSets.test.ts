import { describe, expect, it } from "vitest";
import type { CodeTrail } from "@sentinel/skeleton-core";
import type { TrailSet } from "../data/types";
import {
  METHOD_LABELS,
  availableMethods,
  defaultMethod,
  rowsFor,
  trailFor,
  trailRows,
} from "./trailSets";

// Placeholder fixtures only. No NEC values.
const toc: CodeTrail = {
  keyword: "fixture keyword",
  legs: [
    [
      { level: "chapter", value: "Chapter A" },
      { level: "article", value: "Article B" },
      { level: "section", value: "Section C" },
    ],
  ],
};
const index: CodeTrail = {
  keyword: "fixture keyword",
  legs: [
    [
      { level: "index", value: "Index entry" },
      { level: "section", value: "Section C" },
    ],
  ],
};
const withPart: CodeTrail = {
  keyword: "fixture keyword",
  legs: [
    [
      { level: "chapter", value: "Chapter A" },
      { level: "article", value: "Article B" },
      { level: "part", value: "Part I" },
      { level: "section", value: "Section C" },
    ],
  ],
};

const conduitLike: TrailSet = { toc };
const boxLike: TrailSet = { index, toc };
const motorLike: TrailSet = { index, toc: withPart };

describe("trail helpers", () => {
  it("a set without an Index route offers Table of Contents Lookup alone", () => {
    expect(availableMethods(conduitLike)).toEqual(["toc"]);
    expect(defaultMethod(conduitLike)).toBe("toc");
    expect(trailFor(conduitLike, "index")).toBe(toc);
  });

  it("sets with an Index route offer both, Index Keyword Lookup first", () => {
    for (const set of [boxLike, motorLike]) {
      expect(availableMethods(set)).toEqual(["index", "toc"]);
      expect(defaultMethod(set)).toBe("index");
    }
    expect(trailFor(boxLike, "index")).toBe(index);
    expect(trailFor(boxLike, "toc")).toBe(toc);
  });

  it("a trail with no part step has no part row", () => {
    for (const rows of [trailRows(toc), trailRows(index), rowsFor(conduitLike, "toc")]) {
      expect(rows.some((r) => r.kind === "step" && r.level === "part")).toBe(false);
      expect(rows.some((r) => r.kind === "step" && r.answer.toUpperCase() === "NONE")).toBe(false);
    }
  });

  it("a trail with a part step has a part row", () => {
    const rows = rowsFor(motorLike, "toc");
    expect(rows[0]).toEqual({ kind: "keyword", answer: "fixture keyword" });
    expect(rows.filter((r) => r.kind === "step" && r.level === "part")).toHaveLength(1);
  });

  it("method labels are the two required names", () => {
    expect(METHOD_LABELS.index).toBe("Index Keyword Lookup");
    expect(METHOD_LABELS.toc).toBe("Table of Contents Lookup");
  });
});
