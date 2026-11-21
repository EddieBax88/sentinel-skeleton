// Feature: dropped-input-key, unit tests of the key guards
// Validates: bugfix items 2.1, 2.9, 2.10, 2.11
import { describe, expect, it } from "vitest";
import { fieldsKeyReasons, holdsOwnProtoKey, trailKeyReasons } from "../src/contracts/keyGuards";
import { REASONS } from "../src/io/errors";
import { withOwnKey } from "./support/validArgs";

const OWN_KEY = "__proto__";
const MAX_KEY = 64;

describe("the key guards", () => {
  it("T28 `holdsOwnProtoKey` finds the key at depth, in arrays, and survives cycles and 200000 levels", () => {
    const parsed = JSON.parse('{"a":[{"b":{"__proto__":1}}]}') as unknown;
    expect(holdsOwnProtoKey(parsed)).toBe(true);
    expect(holdsOwnProtoKey(withOwnKey({}, OWN_KEY, 1, 0))).toBe(true);
    expect(holdsOwnProtoKey([withOwnKey({}, OWN_KEY, "", 0)])).toBe(true);
    expect(holdsOwnProtoKey({ outer: { inner: [1, 2, { deep: withOwnKey({}, OWN_KEY, null, 0) }] } })).toBe(true);

    // Not own keys, or no key at all.
    expect(holdsOwnProtoKey({ a: [{ b: {} }] })).toBe(false);
    expect(holdsOwnProtoKey({ __proto__: { inherited: 1 } })).toBe(false);
    for (const plain of ["text", 5, null, undefined, true, [], {}]) expect(holdsOwnProtoKey(plain)).toBe(false);

    // A cycle without the key ends, and a cycle that reaches the key is still found.
    const loop: Record<string, unknown> = {};
    loop.self = loop;
    expect(holdsOwnProtoKey(loop)).toBe(false);
    loop.child = withOwnKey({}, OWN_KEY, 1, 0);
    expect(holdsOwnProtoKey(loop)).toBe(true);

    // 200000 levels, built with a loop and walked without a stack error.
    let bottomWithKey: unknown = withOwnKey({}, OWN_KEY, 1, 0);
    let bottomWithout: unknown = {};
    for (let level = 0; level < 200_000; level += 1) {
      bottomWithKey = { n: bottomWithKey };
      bottomWithout = { n: bottomWithout };
    }
    expect(holdsOwnProtoKey(bottomWithKey)).toBe(true);
    expect(holdsOwnProtoKey(bottomWithout)).toBe(false);
  });

  it("T29 `fieldsKeyReasons` returns each reason once, in the fixed order, and ignores non-objects for key rules", () => {
    const longKey = "k".repeat(MAX_KEY + 1);
    expect(fieldsKeyReasons({ "": 1 }, MAX_KEY)).toEqual([REASONS.empty]);
    expect(fieldsKeyReasons({ [longKey]: 1 }, MAX_KEY)).toEqual([REASONS.tooLong]);
    expect(fieldsKeyReasons({ ["k".repeat(MAX_KEY)]: 1 }, MAX_KEY)).toEqual([]);
    expect(fieldsKeyReasons(withOwnKey({}, OWN_KEY, 1, 0), MAX_KEY)).toEqual([REASONS.unsupported]);

    // The three together, in the fixed order empty, too long, refused key, whatever the order of the keys.
    const all = withOwnKey(withOwnKey({ [longKey]: 1 }, "", 1, 0), OWN_KEY, 1, 0);
    expect(fieldsKeyReasons(all, MAX_KEY)).toEqual([REASONS.empty, REASONS.tooLong, REASONS.unsupported]);
    const reversed = withOwnKey(withOwnKey({}, OWN_KEY, 1, 0), "", 1, 1);
    expect(fieldsKeyReasons({ ...reversed, [longKey]: 1, ["m".repeat(MAX_KEY + 5)]: 2 }, MAX_KEY)).toEqual([
      REASONS.empty,
      REASONS.tooLong,
      REASONS.unsupported,
    ]);

    // Many bad keys give each reason once.
    const many = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`${"x".repeat(MAX_KEY)}${i}`, i]));
    expect(fieldsKeyReasons(many, MAX_KEY)).toEqual([REASONS.tooLong]);

    // Non-objects hold no keys for the key rules. The refused key is still found inside an array.
    for (const plain of ["text", 5, null, undefined, true, [1, 2]]) expect(fieldsKeyReasons(plain, MAX_KEY)).toEqual([]);
    expect(fieldsKeyReasons([withOwnKey({}, OWN_KEY, 1, 0)], MAX_KEY)).toEqual([REASONS.unsupported]);
    expect(fieldsKeyReasons({ a: withOwnKey({}, OWN_KEY, 1, 0) }, MAX_KEY)).toEqual([REASONS.unsupported]);
  });

  it("T30 `trailKeyReasons` returns only the refused-key reason", () => {
    expect(trailKeyReasons(withOwnKey({ keyword: "k", legs: [] }, OWN_KEY, 1, 1))).toEqual([REASONS.unsupported]);
    expect(trailKeyReasons({ keyword: "k", legs: [[withOwnKey({ level: "x", value: "v" }, OWN_KEY, {}, 0)]] })).toEqual([REASONS.unsupported]);
    // Key rules of `fields` do not apply to a trail.
    expect(trailKeyReasons({ "": 1, ["k".repeat(MAX_KEY + 1)]: 2, keyword: "k", legs: [] })).toEqual([]);
    for (const plain of ["text", 5, null, undefined, [], {}]) expect(trailKeyReasons(plain)).toEqual([]);
  });
});
