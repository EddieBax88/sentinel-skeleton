// Feature: checked-facts-mcp, Property 17: Source_Scan reports every planted violation
// Validates: Requirements 4 and 18 (source scan, content rules)
import { execFileSync } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { scanPackage, type RuleId, type Violation } from "../../src/scan/sourceScan";
import type { DataTokens } from "../../src/scan/tokens";
import { assertProperty } from "../support/settings";
import {
  bannedEntries,
  DATA_MODULES,
  dataTokens,
  makeTempPackage,
  pronounSamples,
  RULES_FILE_PATH,
  STEERING_PATH,
  stepPhraseSamples,
} from "../support/violations";

// Every planted token below is built at run time from the data, the steering
// file, or the Rules_File lists. Nothing violating is typed in this file.

let tokens: DataTokens;
let plainStrings: string[];
let rangeNumbers: string[];
let banned: string[];

function isPlain(value: string): boolean {
  return !/[\r\n\0]/.test(value);
}

function collectRangeNumbers(node: unknown, into: Set<number>, seen: WeakSet<object>): void {
  if (typeof node !== "object" || node === null || seen.has(node)) return;
  seen.add(node);
  for (const [key, child] of Object.entries(node)) {
    if (key === "ranges" && typeof child === "object" && child !== null) {
      for (const range of Object.values(child)) {
        for (const bound of Object.values(range as Record<string, unknown>)) {
          if (typeof bound === "number" && Number.isFinite(bound)) into.add(bound);
        }
      }
    }
    collectRangeNumbers(child, into, seen);
  }
}

beforeAll(async () => {
  tokens = await dataTokens();
  plainStrings = [...tokens.strings].filter(isPlain);
  banned = bannedEntries();
  const numbers = new Set<number>();
  const seen = new WeakSet<object>();
  for (const module of DATA_MODULES) {
    const loaded: Record<string, unknown> = await import(pathToFileURL(module.path).href);
    collectRangeNumbers(loaded[module.exportName], numbers, seen);
  }
  rangeNumbers = [...numbers].filter((n) => !tokens.decimals.has(n)).map(String);
  expect(plainStrings.length).toBeGreaterThan(0);
  expect(banned.length).toBeGreaterThan(0);
});

// ---------------------------------------------------------------- layout

type Layout = {
  dirs: string[];
  name: string;
  ext: string;
  before: string[];
  after: string[];
  trailingNewline: boolean;
};

const arbLine = fc.constantFrom("", "alpha beta", "gamma", "delta epsilon zeta", "x = 1;", "// note");
const arbLayout: fc.Arbitrary<Layout> = fc.record({
  dirs: fc.array(fc.constantFrom("a", "pkg", "src", "deep", "x1"), { maxLength: 4 }),
  name: fc.constantFrom("notes", "file", "sample"),
  ext: fc.constantFrom(".txt", ".md", ".ts", ".json", ""),
  before: fc.array(arbLine, { maxLength: 4 }),
  after: fc.array(arbLine, { maxLength: 3 }),
  trailingNewline: fc.boolean(),
});

const arbPrefix = fc.constantFrom("", "alpha ", "(", "_");
const arbSuffix = fc.constantFrom("", " beta", ")", ".", "_");
// Numbers and citations are whole tokens only when no word character touches them.
const arbEdgePrefix = fc.constantFrom("", "alpha ", "(");
const arbEdgeSuffix = fc.constantFrom("", " beta", ")", ".");

function relativePath(layout: Layout): string {
  return path.join(...layout.dirs, `${layout.name}${layout.ext}`);
}

function textFor(layout: Layout, line: string): string {
  const lines = [...layout.before, line, ...layout.after];
  return lines.join("\n") + (layout.trailingNewline ? "\n" : "");
}

type Planted = { violations: Violation[]; file: string; line: number };

/** Writes one file holding the planted line, scans a temporary copy, and returns the result. */
async function plant(layout: Layout, line: string, rulesFile = false): Promise<Planted> {
  const temp = makeTempPackage();
  try {
    const file = temp.write(relativePath(layout), textFor(layout, line));
    const violations = await temp.scan(rulesFile ? file : undefined);
    return { violations, file, line: layout.before.length + 1 };
  } finally {
    temp.cleanup();
  }
}

function expectReported(result: Planted, rule: RuleId, token: string): void {
  const found = result.violations.some(
    (v) => v.path === result.file && v.line === result.line && v.rule === rule && v.token === token,
  );
  expect(found, `expected ${rule} for ${JSON.stringify(token)} at line ${result.line}`).toBe(true);
}

function reportedRules(result: Planted, rule: RuleId): Violation[] {
  return result.violations.filter((v) => v.rule === rule);
}

function applyCase(text: string, mask: number): string {
  return [...text].map((ch, i) => ((mask >> i % 30) & 1 ? ch.toUpperCase() : ch.toLowerCase())).join("");
}

const arbMask = fc.integer({ min: 0, max: 2 ** 30 - 1 });

// ---------------------------------------------------------------- tests

describe("Property 17: Source_Scan reports every planted violation", () => {
  it("reports a plain data string of 12 or more characters", async () => {
    await assertProperty(
      fc.asyncProperty(arbLayout, fc.constantFrom(...plainStrings), arbPrefix, arbSuffix, async (layout, value, pre, post) => {
        const result = await plant(layout, `${pre}${value}${post}`);
        expectReported(result, "data-string", value);
      }),
    );
  });

  it("does not report a plain data string of 11 or fewer characters, or a near copy", async () => {
    await assertProperty(
      fc.asyncProperty(
        arbLayout,
        fc.constantFrom(...plainStrings),
        fc.integer({ min: 1, max: 11 }),
        fc.nat(),
        async (layout, value, size, at) => {
          const short = value.slice(at % (value.length - size + 1), (at % (value.length - size + 1)) + size);
          const shortResult = await plant(layout, short);
          expect(reportedRules(shortResult, "data-string")).toEqual([]);

          // One character removed from the middle of a longer string: not the data string any more.
          const cut = 1 + (at % Math.max(1, value.length - 2));
          const near = value.slice(0, cut) + value.slice(cut + 1);
          if (near.length >= 12 && !tokens.strings.has(near) && !value.includes(near)) {
            const nearResult = await plant(layout, near);
            expect(reportedRules(nearResult, "data-string").map((v) => v.token)).not.toContain(near);
            expect(reportedRules(nearResult, "data-string").map((v) => v.token)).not.toContain(value);
          }
        },
      ),
    );
  });

  it("reports a citation-shaped token that is in the data, whole, of any length", async () => {
    await assertProperty(
      fc.asyncProperty(arbLayout, fc.constantFrom(...tokens.citations), arbEdgePrefix, arbEdgeSuffix, async (layout, value, pre, post) => {
        const result = await plant(layout, `${pre}${value}${post}`);
        expectReported(result, "citation-token", value);
      }),
    );
  });

  it("does not report a citation-shaped token that is not in the data", async () => {
    const arbMade = fc
      .tuple(
        fc.integer({ min: 1000, max: 99999 }),
        fc.integer({ min: 1000, max: 99999 }),
        fc.constantFrom("", "(A)", "(b)(2)"),
        fc.constantFrom("", "Table "),
      )
      .map(([a, b, tail, table]) => `${table}${a}.${b}${tail}`)
      .filter((made) => !tokens.citations.has(made) && !tokens.citations.has(made.replace(/^Table /, "")));
    await assertProperty(
      fc.asyncProperty(arbLayout, arbMade, arbPrefix, arbSuffix, async (layout, made, pre, post) => {
        const result = await plant(layout, `${pre}${made}${post}`);
        expect(reportedRules(result, "citation-token")).toEqual([]);
      }),
    );
  });

  it("reports a decimal number from a sourced value field as a whole token", async () => {
    const decimals = [...tokens.decimals].map(String).filter((text) => /^\d+\.\d+$/.test(text));
    expect(decimals.length).toBeGreaterThan(0);
    await assertProperty(
      fc.asyncProperty(arbLayout, fc.constantFrom(...decimals), arbEdgePrefix, arbEdgeSuffix, async (layout, value, pre, post) => {
        const result = await plant(layout, `${pre}${value}${post}`);
        expectReported(result, "decimal-number", value);
      }),
    );
  });

  it("does not report a whole number or a number from ranges", async () => {
    const arbNumber = rangeNumbers.length === 0
      ? fc.nat(100000).map(String)
      : fc.oneof(fc.nat(100000).map(String), fc.constantFrom(...rangeNumbers));
    await assertProperty(
      fc.asyncProperty(arbLayout, arbNumber, arbPrefix, arbSuffix, async (layout, value, pre, post) => {
        const result = await plant(layout, `${pre}${value}${post}`);
        expect(reportedRules(result, "decimal-number")).toEqual([]);
      }),
    );
  });

  it("does not report a decimal number inside a longer numeric token", async () => {
    const decimals = [...tokens.decimals].map(String).filter((text) => /^\d+\.\d+$/.test(text));
    await assertProperty(
      fc.asyncProperty(
        arbLayout,
        fc.constantFrom(...decimals),
        fc.constantFrom("7", "42"),
        fc.constantFrom("lead", "trail", "chain"),
        async (layout, value, digits, where) => {
          const longer = where === "lead" ? `${digits}${value}` : where === "trail" ? `${value}${digits}` : `${value}.${digits}`;
          fc.pre(where === "chain" || !tokens.decimals.has(Number(longer)));
          const result = await plant(layout, longer);
          expect(reportedRules(result, "decimal-number").map((v) => v.token)).not.toContain(value);
          expect(reportedRules(result, "decimal-number")).toEqual([]);
        },
      ),
    );
  });

  it("reports a step phrase in any case and separator", async () => {
    await assertProperty(
      fc.asyncProperty(
        arbLayout,
        fc.constantFrom(...stepPhraseSamples()),
        fc.constantFrom(" ", "-"),
        arbMask,
        arbPrefix,
        arbSuffix,
        async (layout, sample, separator, mask, pre, post) => {
          const phrase = applyCase(sample.replace(/[ -]/, separator), mask);
          const result = await plant(layout, `${pre}${phrase}${post}`);
          expectReported(result, "step-count", phrase);
        },
      ),
    );
  });

  it("reports an extracted banned entry in any case, and in the Rules_File too", async () => {
    await assertProperty(
      fc.asyncProperty(
        arbLayout,
        fc.constantFrom(...banned),
        arbMask,
        arbPrefix,
        arbSuffix,
        fc.boolean(),
        async (layout, entry, mask, pre, post, inRulesFile) => {
          const text = applyCase(entry, mask);
          const result = await plant(layout, `${pre}${text}${post}`, inRulesFile);
          expectReported(result, "banned-word", text);
        },
      ),
    );
  });

  it("reports a pronoun as a whole word in any letter case", async () => {
    await assertProperty(
      fc.asyncProperty(
        arbLayout,
        fc.constantFrom(...pronounSamples()),
        arbMask,
        arbPrefix,
        arbSuffix,
        async (layout, word, mask, pre, post) => {
          const text = applyCase(word, mask);
          const result = await plant(layout, `${pre}${text}${post}`);
          expectReported(result, "pronoun", text);
        },
      ),
    );
  });

  it("does not report a pronoun inside a longer word, and exempts the Rules_File from pronouns and step phrases", async () => {
    const arbLetters = fc.stringMatching(/^[a-z]{0,3}$/);
    await assertProperty(
      fc.asyncProperty(
        arbLayout,
        fc.constantFrom(...pronounSamples()),
        arbLetters,
        arbLetters,
        arbMask,
        fc.constantFrom(...stepPhraseSamples()),
        async (layout, word, lead, trail, mask, step) => {
          fc.pre(lead.length + trail.length > 0);
          // Skip a longer word that is itself on the pronoun list, in any letter case.
          fc.pre(!pronounSamples().includes(`${lead}${word}${trail}`.toLowerCase()));
          const inside = `${lead}${applyCase(word, mask)}${trail}`;
          const result = await plant(layout, inside);
          expect(reportedRules(result, "pronoun")).toEqual([]);

          const exempt = await plant(layout, `${word} ${step}`, true);
          expect(reportedRules(exempt, "pronoun")).toEqual([]);
          expect(reportedRules(exempt, "step-count")).toEqual([]);
          const outside = await plant(layout, `${word} ${step}`, false);
          expectReported(outside, "pronoun", word);
          expectReported(outside, "step-count", step);
        },
      ),
    );
  });

  it("reports no violation for a copy with no planted token", async () => {
    await assertProperty(
      fc.asyncProperty(arbLayout, fc.array(arbLine, { maxLength: 4 }), async (layout, extra) => {
        const temp = makeTempPackage();
        try {
          temp.write(relativePath(layout), textFor({ ...layout, before: [...layout.before, ...extra] }, "plain words"));
          expect(await temp.scan()).toEqual([]);
        } finally {
          temp.cleanup();
        }
      }),
    );
  });

  it("skips node_modules, binary files, and files that version control ignores", async () => {
    await assertProperty(
      fc.asyncProperty(
        arbLayout,
        fc.constantFrom(...pronounSamples()),
        fc.constantFrom(...stepPhraseSamples()),
        fc.constantFrom(...banned),
        async (layout, word, step, entry) => {
          const line = `${word} ${step} ${entry}`;
          const temp = makeTempPackage();
          try {
            execFileSync("git", ["init", "-q"], { cwd: temp.root });
            temp.write(".gitignore", "ignored-folder/\n");
            const nested = temp.write(path.join(...layout.dirs, "node_modules", "dep", "index.txt"), textFor(layout, line));
            const binary = temp.write(relativePath(layout) + ".bin", `\0${textFor(layout, line)}`);
            const ignored = temp.write(path.join("ignored-folder", "inside.txt"), textFor(layout, line));
            const control = temp.write(path.join(...layout.dirs, "control.txt"), textFor(layout, line));
            const violations = await temp.scan();
            const paths = new Set(violations.map((v) => v.path));
            expect(paths.has(nested)).toBe(false);
            expect(paths.has(binary)).toBe(false);
            expect(paths.has(ignored)).toBe(false);
            expect(paths.has(control)).toBe(true);
          } finally {
            temp.cleanup();
          }
        },
      ),
    );
  });

  it("fails naming a removed data file or steering file while the other checks still run", async () => {
    await assertProperty(
      fc.asyncProperty(
        arbLayout,
        fc.nat(DATA_MODULES.length - 1),
        fc.constantFrom(...pronounSamples()),
        fc.constantFrom(...plainStrings),
        async (layout, which, word, value) => {
          const temp = makeTempPackage();
          try {
            const file = temp.write(relativePath(layout), textFor(layout, `${word}\n${value}`));
            const missingData = path.join(temp.root, "missing-data-file.ts");
            const modules = DATA_MODULES.map((m, i) => (i === which ? { ...m, path: missingData } : m));
            const withoutData = await scanPackage({
              packageRoot: temp.root,
              dataModules: modules,
              steeringPath: STEERING_PATH,
              rulesFilePath: RULES_FILE_PATH,
            });
            expect(withoutData.some((v) => v.rule === "data-file-unreadable" && v.path === missingData)).toBe(true);
            expect(withoutData.some((v) => v.rule === "pronoun" && v.path === file)).toBe(true);

            const missingSteering = path.join(temp.root, "missing-steering-file.md");
            const withoutSteering = await scanPackage({
              packageRoot: temp.root,
              dataModules: DATA_MODULES,
              steeringPath: missingSteering,
              rulesFilePath: RULES_FILE_PATH,
            });
            expect(
              withoutSteering.some((v) => v.rule === "banned-list-unavailable" && v.path === missingSteering),
            ).toBe(true);
            expect(withoutSteering.some((v) => v.rule === "pronoun" && v.path === file)).toBe(true);
          } finally {
            temp.cleanup();
          }
        },
      ),
    );
  });
});
