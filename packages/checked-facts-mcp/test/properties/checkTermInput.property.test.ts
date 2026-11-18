// Feature: term-pack, Property 13: check_term rejects bad input before any lookup
// Validates: Requirements 7.2, 7.12, 10.20
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { TOOL_NAMES } from "../../src/contracts/names";
import { REASONS } from "../../src/io/errors";
import { buildMirror, type Mirror } from "../support/mirror";
import { startServer, useSessionCleanup, type ServerSession } from "../support/mcpClient";
import { assertProperty } from "../support/settings";
import { injectTermPacks, makeEntry, makePack, makePair, PLACEHOLDER_TERM, PLACEHOLDER_WORDING } from "../support/termFixtures";

useSessionCleanup();

// The server loads one fixture pack whose checked entry matches PLACEHOLDER_TERM.
// A bad term must give the input error, never a found or not-in-data answer, so
// no lookup ran. A valid call before and after must return the same bytes.

let mirror: Mirror;
let session: ServerSession;

beforeAll(async () => {
  mirror = buildMirror();
  const pack = makePack([makeEntry(PLACEHOLDER_TERM)]);
  injectTermPacks(mirror, [makePair("alpha", pack)]);
  session = await startServer({ args: [mirror.startPath], reportTiming: false });
}, 120_000);

afterAll(async () => {
  await session?.close();
  mirror?.dispose();
});

type Bad = { args: Record<string, unknown>; reason: string };

const arbLetter = fc.constantFrom("a", "b", "q", "z");
const arbAstral = fc.constantFrom("\u{1d4d0}", "\u{1f47b}", "\u{1f383}");
const arbExtra = fc.nat({ max: 40 });

const arbMissing: fc.Arbitrary<Bad> = fc.constant({ args: {}, reason: REASONS.missing });

const arbWrongType: fc.Arbitrary<Bad> = fc
  .oneof(
    fc.integer(),
    fc.double({ noNaN: true, noDefaultInfinity: true }),
    fc.boolean(),
    fc.constant(null),
    fc.array(fc.string({ maxLength: 5 }), { maxLength: 3 }),
    fc.constant({}),
    fc.record({ term: fc.string({ maxLength: 5 }) }),
  )
  .map((term) => ({ args: { term }, reason: REASONS.wrongType }));

const arbTooLong: fc.Arbitrary<Bad> = fc
  .oneof(
    fc.tuple(arbLetter, arbExtra).map(([c, n]) => c.repeat(201 + n)),
    // Over 200 code points while every code point is outside the basic plane.
    fc.tuple(arbAstral, arbExtra).map(([c, n]) => c.repeat(201 + n)),
    // Padded: the length counts before trimming.
    fc.tuple(arbLetter, arbExtra).map(([c, n]) => `${c}${" ".repeat(200 + n)}`),
  )
  .map((term) => ({ args: { term }, reason: REASONS.tooLong }));

const arbBlank: fc.Arbitrary<Bad> = fc
  .array(fc.constantFrom(" ", "\t", "\n", "\r", "\u00a0", "\u2003"), { minLength: 0, maxLength: 20 })
  .map((a) => ({ args: { term: a.join("") }, reason: REASONS.blank }));

const arbBad = fc.oneof(arbMissing, arbWrongType, arbTooLong, arbBlank);

describe("Property 13: check_term rejects bad input before any lookup", () => {
  it("a missing, non-string, over-long, or blank term returns the input error naming term", async () => {
    const valid = await session.callTool(TOOL_NAMES.checkTerm, { term: PLACEHOLDER_TERM });
    expect(valid.isError).toBe(false);
    expect(valid.text).toContain(PLACEHOLDER_WORDING);

    await assertProperty(
      fc.asyncProperty(arbBad, async (bad) => {
        const outcome = await session.callTool(TOOL_NAMES.checkTerm, bad.args);
        expect(outcome.isError).toBe(true);
        // The SDK checks the same schema first and words the error its own way. Either shape names
        // the field `term` with the one fixed reason and holds no result.
        const sdk = `MCP error -32602: Input validation error: Invalid arguments for tool check_term: ${bad.reason} at term`;
        const template = `input error: field term: ${bad.reason}`;
        expect([sdk, template]).toContain(outcome.text);
        expect(outcome.text.includes(PLACEHOLDER_WORDING)).toBe(false);

        const after = await session.callTool(TOOL_NAMES.checkTerm, { term: PLACEHOLDER_TERM });
        expect(after.isError).toBe(false);
        expect(after.text).toBe(valid.text);
      }),
      { numRuns: 120 },
    );
  }, 300_000);

  it("a term of exactly 200 code points is not rejected as too long", async () => {
    const outcome = await session.callTool(TOOL_NAMES.checkTerm, { term: "\u{1f47b}".repeat(200) });
    expect(outcome.isError).toBe(false);
  });
});
