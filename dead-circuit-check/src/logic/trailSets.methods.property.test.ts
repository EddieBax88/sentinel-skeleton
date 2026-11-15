import { describe, it } from "vitest";
import fc from "fast-check";
import type { CodeTrail, TrailLevel } from "@sentinel/skeleton-core";
import type { TrailSet } from "../data/types";
import { availableMethods, defaultMethod, rowsFor } from "./trailSets";

// Placeholder-shaped trails only. No NEC values.
const text = fc.string({ minLength: 1, maxLength: 30 }).filter((s) => s.trim().length > 0);

const trailOf = (levels: readonly TrailLevel[]) =>
  fc
    .tuple(text, fc.array(text, { minLength: levels.length, maxLength: levels.length }))
    .map(
      ([keyword, values]): CodeTrail => ({
        keyword,
        legs: [
          levels.map((level, i) => ({ level, value: values[i] as string })) as unknown as [
            { level: TrailLevel; value: string },
            ...{ level: TrailLevel; value: string }[],
          ],
        ],
      }),
    );

const indexTrail = trailOf(["index", "section"]);
const tocTrail = trailOf(["chapter", "article", "section"]);
const tocPartTrail = trailOf(["chapter", "article", "part", "section"]);

const trailSet: fc.Arbitrary<TrailSet> = fc.record({
  index: fc.option(indexTrail, { nil: undefined }),
  toc: fc.oneof(tocTrail, tocPartTrail),
}).map(({ index, toc }) => (index === undefined ? { toc } : { index, toc }));

describe("trailSets methods and rows", () => {
  // Feature: dead-circuit-check, Property 11: Trail methods and rows
  // **Validates: Requirements 7.13, 9.5, 9.6, 9.8, 9.9**
  it("offers methods by Index route, defaults to the first, and builds rows from the selected trail", () => {
    fc.assert(
      fc.property(trailSet, (set) => {
        const methods = availableMethods(set);
        const expected = set.index !== undefined ? ["index", "toc"] : ["toc"];
        if (JSON.stringify(methods) !== JSON.stringify(expected)) return false;
        if (defaultMethod(set) !== methods[0]) return false;

        for (const method of methods) {
          const trail = method === "index" ? (set.index as CodeTrail) : set.toc;
          const rows = rowsFor(set, method);
          const steps = trail.legs.flat();
          if (rows.length !== steps.length + 1) return false;
          const first = rows[0];
          if (first?.kind !== "keyword" || first.answer !== trail.keyword) return false;
          const rest = rows.slice(1);
          for (let i = 0; i < steps.length; i++) {
            const row = rest[i];
            if (row?.kind !== "step") return false;
            if (row.level !== steps[i]?.level || row.answer !== steps[i]?.value) return false;
          }
          const hasPartStep = steps.some((s) => s.level === "part");
          const hasPartRow = rest.some((r) => r.kind === "step" && r.level === "part");
          if (hasPartStep !== hasPartRow) return false;
        }
        return true;
      }),
      { numRuns: 100 },
    );
  });
});
