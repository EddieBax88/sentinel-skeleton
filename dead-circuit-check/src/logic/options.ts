// Wrong options for each pick, capped at three, in a deterministic order.
// Pure functions. No random read: order comes from a hash of the seed.
// Pools are built only from Data_Sets and founder `extraOptions`.

import type { Candidate } from "./calc/result";
import type { AnyDataSet } from "./registry";

export const WRONG_OPTION_CAP = 3;

/** Internal key of one motor table row. Never shown on screen. */
export const tableRowKey = (motor: string, voltage: string, phase: string): string =>
  `${motor}|${voltage}|${phase}`;

export type PoolEntry = { value: string; rankHint?: number; kind?: "fitsNotMinimum" | "wrong" };
export type PickOptions = { values: string[]; short: boolean };

const norm = (s: string): string => s.trim().toLowerCase();

/** FNV-1a, 32-bit. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Removes entries equal to `exclude` under `norm`, and duplicates; first entry wins. */
function cleanPool(exclude: string, pool: readonly PoolEntry[]): PoolEntry[] {
  const seen = new Set<string>([norm(exclude)]);
  const out: PoolEntry[] = [];
  for (const e of pool) {
    const k = norm(e.value);
    if (k.length === 0 || seen.has(k)) continue;
    seen.add(k);
    out.push(e);
  }
  return out;
}

function hashOrder(entries: readonly PoolEntry[], seed: string): PoolEntry[] {
  return entries
    .map((e) => ({ e, h: hash(`${seed}|${norm(e.value)}`) }))
    .sort((a, b) => a.h - b.h || (a.e.value < b.e.value ? -1 : a.e.value > b.e.value ? 1 : 0))
    .map((x) => x.e);
}

/**
 * Pick the size: interleave fits-but-not-minimum and over-limit entries, nearest `rankHint`
 * to the correct pick first, starting with fitsNotMinimum when one exists.
 */
function interleave(entries: readonly PoolEntry[], correctRank: number | undefined): PoolEntry[] {
  const dist = (e: PoolEntry): number =>
    correctRank === undefined || e.rankHint === undefined ? 0 : Math.abs(e.rankHint - correctRank);
  const byNearest = (a: PoolEntry, b: PoolEntry): number =>
    dist(a) - dist(b) || (a.value < b.value ? -1 : a.value > b.value ? 1 : 0);
  const fits = entries.filter((e) => e.kind === "fitsNotMinimum").sort(byNearest);
  const rest = entries.filter((e) => e.kind !== "fitsNotMinimum").sort(byNearest);
  const out: PoolEntry[] = [];
  let i = 0;
  let j = 0;
  let takeFits = true;
  while (out.length < WRONG_OPTION_CAP && (i < fits.length || j < rest.length)) {
    if ((takeFits && i < fits.length) || j >= rest.length) out.push(fits[i++] as PoolEntry);
    else out.push(rest[j++] as PoolEntry);
    takeFits = !takeFits;
  }
  return out;
}

/**
 * Builds the option list for one pick: up to three wrong options plus the correct pick.
 * `short` is true when the pool had no wrong option. The seed fixes the display order
 * and the correct pick's position; for a tagged pool it does not change which entries are chosen.
 */
export function buildOptions(correct: string, pool: readonly PoolEntry[], seed: string): PickOptions {
  const correctEntry = pool.find((e) => norm(e.value) === norm(correct));
  const cleaned = cleanPool(correct, pool);
  const tagged = cleaned.some((e) => e.kind !== undefined);
  const chosen = tagged
    ? interleave(cleaned, correctEntry?.rankHint)
    : hashOrder(cleaned, seed).slice(0, WRONG_OPTION_CAP);
  const wrong = hashOrder(chosen, seed).map((e) => e.value);
  const at = hash(`${seed}|position`) % (wrong.length + 1);
  const values = [...wrong.slice(0, at), correct, ...wrong.slice(at)];
  return { values, short: wrong.length === 0 };
}

// ---------------------------------------------------------------------------
// Pools
// ---------------------------------------------------------------------------

export type Pools = {
  /**
   * Keywords of the other Data_Sets on the given route, plus extraOptions.keyword. A keyword that
   * is correct for the current Data_Set on its other route is never offered. With no route,
   * every trail of every Data_Set counts (used by tests that look at the whole pool).
   */
  keyword(method?: "index" | "toc"): PoolEntry[];
  /** Values at one trail level across every trail, plus extraOptions[level]. */
  step(level: string): PoolEntry[];
  /**
   * Other keys of the named entry group of the current Data_Set. A group that is a list of
   * table rows gives each row as `motor|voltage|phase`; the key is internal and never shown.
   */
  lookUp(group: string): PoolEntry[];
  /** Candidates of the list, tagged for the Pick the size interleave. */
  pickSize(candidates: readonly Candidate[]): PoolEntry[];
};

/** Builds the pools for `current`. `all` holds every Data_Set the pools may draw from. */
export function buildPools(all: readonly AnyDataSet[], current: AnyDataSet): Pools {
  const sets = all.includes(current) ? all : [...all, current];
  const extra = (key: string): PoolEntry[] =>
    sets.flatMap((d) => d.extraOptions?.[key] ?? []).map((value) => ({ value }));
  const trails = sets.flatMap((d) => [d.trails.index, d.trails.toc]).filter((t) => t !== undefined);

  return {
    keyword: (method) => {
      if (method === undefined) return [...trails.map((t) => ({ value: t.keyword })), ...extra("keyword")];
      const otherRoute = current.trails[method === "index" ? "toc" : "index"]?.keyword;
      const ownOther = otherRoute === undefined ? "" : norm(otherRoute);
      const sameRoute = sets
        .filter((d) => d !== current)
        .map((d) => d.trails[method]?.keyword)
        .filter((k): k is string => k !== undefined)
        .map((value) => ({ value }));
      return [...sameRoute, ...extra("keyword")].filter((e) => norm(e.value) !== ownOther);
    },
    step: (level) => [
      ...trails.flatMap((t) =>
        t.legs.flatMap((leg) => leg.filter((s) => s.level === level).map((s) => ({ value: s.value }))),
      ),
      ...extra(level),
    ],
    lookUp: (group) => {
      const g = (current as unknown as Record<string, unknown>)[group];
      if (Array.isArray(g)) {
        return g
          .filter((r): r is { motor: string; voltage: string; phase: string } =>
            typeof r === "object" && r !== null && "motor" in r && "voltage" in r && "phase" in r,
          )
          .map((r) => ({ value: tableRowKey(r.motor, r.voltage, r.phase) }));
      }
      if (g === null || typeof g !== "object") return [];
      return Object.keys(g).map((value) => ({ value }));
    },
    pickSize: (candidates) =>
      candidates.map((c) => ({
        value: c.key,
        rankHint: c.order,
        kind: c.status === "within" ? ("fitsNotMinimum" as const) : ("wrong" as const),
      })),
  };
}
