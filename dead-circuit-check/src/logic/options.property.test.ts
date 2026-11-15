// Feature: dead-circuit-check, Property 26: Wrong options come from founder data, are capped at three, and are deterministic
// **Validates: Requirements 13.16, 13.21, 13.22**

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { arbDistinctOrderCandidates, arbOptionSeed } from "../../test/support/arbitraries.stage";
import { fixtures } from "../../test/support/arbitraries";
import { WRONG_OPTION_CAP, buildOptions, buildPools, type PoolEntry } from "./options";
import type { AnyDataSet } from "./registry";

const norm = (s: string): string => s.trim().toLowerCase();
const RUNS = { numRuns: 150 };

const all: AnyDataSet[] = [fixtures.boxFill, fixtures.conduit, fixtures.motor];

/** Every pool the fixtures can produce: keyword, each trail level, and each entry group. */
function fixturePools(): { name: string; pool: PoolEntry[] }[] {
  const out: { name: string; pool: PoolEntry[] }[] = [];
  for (const current of all) {
    const pools = buildPools(all, current);
    out.push({ name: `keyword`, pool: pools.keyword() });
    const levels = new Set<string>();
    for (const t of [current.trails.index, current.trails.toc]) {
      for (const leg of t?.legs ?? []) for (const s of leg) levels.add(s.level);
    }
    for (const level of levels) out.push({ name: `step:${level}`, pool: pools.step(level) });
    for (const [group, g] of Object.entries(current)) {
      if (g !== null && typeof g === "object" && !Array.isArray(g)) {
        out.push({ name: `lookUp:${group}`, pool: pools.lookUp(group) });
      }
    }
  }
  return out.filter((p) => p.pool.length > 0);
}

const pools = fixturePools();

/** A pool from the fixtures, a correct pick (member of the pool or an outside value), and a seed. */
const arbCase = fc
  .record({
    entry: fc.constantFrom(...pools),
    seed: arbOptionSeed,
    pickIndex: fc.nat({ max: 1000 }),
    outside: fc.boolean(),
  })
  .map(({ entry, seed, pickIndex, outside }) => ({
    pool: entry.pool,
    seed,
    correct: outside ? "zz-outside-pick" : (entry.pool[pickIndex % entry.pool.length] as PoolEntry).value,
  }));

describe("Property 26: options from fixture pools", () => {
  it("has fixture pools to test", () => {
    expect(pools.length).toBeGreaterThan(0);
  });

  it("wrong options come from the pool, differ from the correct pick, appear once, and are capped", () => {
    fc.assert(
      fc.property(arbCase, ({ pool, seed, correct }) => {
        const { values } = buildOptions(correct, pool, seed);
        const poolValues = new Set(pool.map((e) => e.value));
        const correctAt = values.filter((v) => v === correct);
        expect(correctAt).toHaveLength(1);
        const wrong = values.filter((v) => v !== correct);
        expect(wrong.length).toBeLessThanOrEqual(WRONG_OPTION_CAP);
        expect(values.length).toBeLessThanOrEqual(WRONG_OPTION_CAP + 1);
        for (const w of wrong) {
          expect(poolValues.has(w)).toBe(true);
          expect(norm(w)).not.toBe(norm(correct));
        }
        expect(new Set(values.map(norm)).size).toBe(values.length);
      }),
      RUNS,
    );
  });

  it("returns deeply equal results for the same arguments", () => {
    fc.assert(
      fc.property(arbCase, ({ pool, seed, correct }) => {
        expect(buildOptions(correct, pool, seed)).toEqual(buildOptions(correct, pool, seed));
      }),
      RUNS,
    );
  });
});

describe("Property 26: Pick the size mixes both kinds", () => {
  it("chosen wrong options include one fitting non-minimum and one over-limit entry", () => {
    const arbSizeCase = fc
      .record({ cands: arbDistinctOrderCandidates, pickIndex: fc.nat({ max: 100 }), seed: arbOptionSeed })
      .map(({ cands, pickIndex, seed }) => ({
        cands,
        correct: cands[pickIndex % cands.length]!,
        seed,
      }))
      .filter(({ cands, correct }) => {
        const rest = cands.filter((c) => c.key !== correct.key);
        return rest.some((c) => c.status === "within") && rest.some((c) => c.status !== "within");
      });

    fc.assert(
      fc.property(arbSizeCase, ({ cands, correct, seed }) => {
        const pool = buildPools(all, fixtures.boxFill).pickSize(cands);
        const { values } = buildOptions(correct.key, pool, seed);
        const wrong = values.filter((v) => v !== correct.key);
        const statusOf = (key: string) => cands.find((c) => c.key === key)?.status;
        expect(wrong.length).toBeLessThanOrEqual(WRONG_OPTION_CAP);
        expect(wrong.some((k) => statusOf(k) === "within")).toBe(true);
        expect(wrong.some((k) => statusOf(k) === "over")).toBe(true);
        expect(values.filter((v) => v === correct.key)).toHaveLength(1);
        expect(buildOptions(correct.key, pool, seed)).toEqual({ values, short: false });
      }),
      RUNS,
    );
  });
});
