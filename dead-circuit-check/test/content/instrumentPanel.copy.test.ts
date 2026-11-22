import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FIXED, LABELS, PROSE, STATUS_WORDS } from "../../src/copy/strings";
import { buildRungModel } from "../../src/logic/rungModel";
import { BANNED_RULES } from "../support/bannedTerms";
import { APP_ROOT, read, sourceFiles } from "../support/files";
import { READING_LIMITS, analyzeText } from "../support/readingLevel";
import { okResultOf } from "../support/rungArbitraries";

// Validates: Requirements 4.12, 12.9 (D10)
// Each D1 and N1 string equals its stored value character for character (U+2014 as an escape in this file).

const EXPECTED = {
  contactClosed: "Closed",
  contactOpen: "Open",
  contactFault: "Open \u2014 fault",
  contactNoPower: "No power",
  railOneTag: "L1",
  railTwoTag: "L2",
  checkFill: "Fill check",
  checkConductor: "Conductor check",
  checkBreaker: "Breaker check",
  lightLabel: "Result",
  lightUnlitFault: "Open circuit",
  lightUnlitNone: "No result yet",
  meterBothClear: "Both checks clear",
  noValue: "--",
  presetFourInchSquareBox: "4-inch square box",
  presetOverfilledBox: "Overfilled box",
  presetTwelveAwgInHalfInchEmt: "#12 in 1/2-inch EMT",
  presetFiveHpMotor: "5 HP motor",
  presetUndersizedConductor: "Undersized conductor",
} as const;

const entries = Object.entries(EXPECTED) as [keyof typeof EXPECTED, string][];
const strings = join(APP_ROOT, "src", "copy", "strings.ts");
const asSource = (value: string): string => `"${value.replace("\u2014", "\\u2014")}"`;

describe("instrument panel copy", () => {
  it.each(entries)("FIXED.%s equals its stored value", (key, value) => {
    expect(FIXED[key]).toBe(value);
  });

  it("the fault word holds U+2014 and the source file stays ASCII", () => {
    expect(FIXED.contactFault.charCodeAt(5)).toBe(0x2014);
    expect(/^[\x00-\x7F]*$/.test(read(strings))).toBe(true);
    expect(read(strings)).toContain('"Open \\u2014 fault"');
    expect(read(strings)).not.toContain("\u2014");
  });

  it.each(entries)("FIXED.%s is in no PROSE or LABELS entry", (_key, value) => {
    expect(Object.values(PROSE)).not.toContain(value);
    const labels: string[] = [];
    const walk = (n: unknown) => {
      if (typeof n === "string") labels.push(n);
      else if (n && typeof n === "object") Object.values(n).forEach(walk);
    };
    walk(LABELS);
    expect(labels).not.toContain(value);
  });

  it.each(entries)("FIXED.%s has one literal in the source, in strings.ts", (key, value) => {
    const holders = sourceFiles().filter((f) => read(f).includes(asSource(value)));
    expect(holders, `${key} ${value}`).toEqual([strings]);
    const count = read(strings).split(asSource(value)).length - 1;
    expect(count, `${key} appears in strings.ts`).toBe(1);
  });

  it.each(entries)("FIXED.%s passes the banned-term rules and the sentence length limit", (_key, value) => {
    for (const r of BANNED_RULES) expect(value.match(r.pattern), r.id).toBeNull();
    expect(analyzeText(value).averageSentenceLength).toBeLessThanOrEqual(READING_LIMITS.maxAverageSentenceLength);
  });

  it("the word Energized is in no stored string", () => {
    const all: string[] = [];
    const walk = (n: unknown) => {
      if (typeof n === "string") all.push(n);
      else if (n && typeof n === "object") Object.values(n).forEach(walk);
    };
    walk(FIXED);
    walk(PROSE);
    walk(LABELS);
    expect(all.filter((s) => /energized/i.test(s))).toEqual([]);
  });
});

describe("the motor fault words of Change M1", () => {
  const view = (conductor: "over" | "within", breaker: "over" | "within") =>
    buildRungModel({
      kind: "motor",
      rows: [],
      result: okResultOf("motor", [conductor, breaker], { tableCurrent: 1, minAmpacity: 1, allowedBreaker: 1 }, { overall: null, usedKeys: {} }),
    });

  it("is the Check label, a colon, one space, and the existing status word", () => {
    expect(view("over", "within").meter.stateWord).toBe(`${FIXED.checkConductor}: ${STATUS_WORDS.min.over}`);
    expect(view("within", "over").meter.stateWord).toBe(`${FIXED.checkBreaker}: ${STATUS_WORDS.max.over}`);
    expect(view("over", "within").meter.stateWord).toBe("Conductor check: Too small");
    expect(view("within", "over").meter.stateWord).toBe("Breaker check: Over the maximum");
  });

  it("is stored as no full phrase in the source", () => {
    for (const phrase of ["Conductor check: Too small", "Breaker check: Over the maximum"]) {
      const holders = sourceFiles().filter((f) => read(f).includes(phrase));
      expect(holders, phrase).toEqual([]);
    }
  });
});
