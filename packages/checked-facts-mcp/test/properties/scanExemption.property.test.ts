// Feature: checked-facts-mcp, Property 19: The scan exemption covers exactly the Rules_File
// Validates: the Rules_File exemption requirements for the Source_Scan (R18.2, R18.4, R18.5, R18.6)
import { readFileSync } from "node:fs";
import path from "node:path";
import * as fc from "fast-check";
import { afterEach, describe, expect, it } from "vitest";
import { numberBeforeStepPattern, pronounPattern } from "../../src/scan/contentRules";
import type { Violation } from "../../src/scan/sourceScan";
import { assertProperty } from "../support/settings";
import {
  RULES_FILE_PATH,
  bannedEntries,
  dataSamples,
  makeTempPackage,
  onePerLine,
  pronounSamples,
  stepPhraseSamples,
  type TempPackage,
} from "../support/violations";

const EXEMPT_RULES = new Set<string>(["step-count", "pronoun"]);
const RULES_RELATIVE = "src/scan/rulesFile.ts";

const open: TempPackage[] = [];
function tempPackage(): TempPackage {
  const made = makeTempPackage();
  open.push(made);
  return made;
}
afterEach(() => {
  for (const made of open.splice(0)) made.cleanup();
});

function exemptRuleViolations(all: readonly Violation[], file: string): Violation[] {
  return all.filter((v) => v.path === file && EXEMPT_RULES.has(v.rule));
}

/** A pronoun in a random letter case, or a step phrase in a random letter case. */
const patternText = fc
  .oneof(
    fc.constantFrom(...pronounSamples()),
    fc.constantFrom(...stepPhraseSamples()),
  )
  .chain((text) =>
    fc.constantFrom(text, text.toUpperCase(), text.toLowerCase()),
  );

const patternLines = fc.array(patternText, { minLength: 1, maxLength: 6 });

const segment = fc.stringMatching(/^[a-z]{1,8}$/).map((s) => `d${s}`);
const otherPath = fc
  .tuple(
    fc.array(segment, { minLength: 0, maxLength: 5 }),
    fc.oneof(
      segment.map((s) => `${s}.ts`),
      fc.constant("rulesFile.ts"),
      fc.constant("rulesFile.copy.ts"),
    ),
    fc.boolean(),
  )
  .map(([folders, name, underScan]) =>
    [...(underScan ? ["src", "scan"] : []), ...folders, name].join("/"),
  )
  .filter((relative) => relative !== RULES_RELATIVE);

/** Expected line numbers for a text, computed with the rule patterns. */
function expectedLines(text: string): Set<number> {
  const lines = new Set<number>();
  text.split("\n").forEach((line, index) => {
    if (numberBeforeStepPattern().test(line) || pronounPattern().test(line)) lines.add(index + 1);
  });
  return lines;
}

describe("Property 19: the scan exemption covers exactly the Rules_File", () => {
  it("reports no step or pronoun violation in the Rules_File path, and reports the same text in any other file", async () => {
    await assertProperty(
      fc.asyncProperty(patternLines, fc.uniqueArray(otherPath, { minLength: 1, maxLength: 4 }), async (lines, others) => {
        const text = onePerLine(lines);
        const pkg = tempPackage();
        const exempt = pkg.write(RULES_RELATIVE, text);
        const writtenOthers = others.map((relative) => pkg.write(relative, text));
        const found = await pkg.scan(exempt);

        expect(exemptRuleViolations(found, exempt)).toEqual([]);

        const wanted = expectedLines(text);
        expect(wanted.size).toBeGreaterThan(0);
        for (const file of writtenOthers) {
          const reported = exemptRuleViolations(found, file);
          expect(reported.length).toBeGreaterThan(0);
          expect(new Set(reported.map((v) => v.line))).toEqual(wanted);
          for (const v of reported) expect(v.line).toBeGreaterThan(0);
        }

        // The set of paths that hold the text and are not reported is the Rules_File alone.
        const written = [exempt, ...writtenOthers];
        const unreported = written.filter((file) => exemptRuleViolations(found, file).length === 0);
        expect(unreported).toEqual([exempt]);

        pkg.cleanup();
        open.splice(open.indexOf(pkg), 1);
      }),
    );
  });

  it("still reports a planted data string, citation, decimal, and banned entry in the Rules_File path", async () => {
    const samples = await dataSamples();
    const banned = bannedEntries();
    expect(banned.length).toBeGreaterThan(0);
    const planted = [
      { rule: "data-string", text: samples.dataString },
      { rule: "citation-token", text: samples.citation },
      { rule: "decimal-number", text: samples.decimal },
      { rule: "banned-word", text: banned[0] },
    ] as const;

    await assertProperty(
      fc.asyncProperty(fc.shuffledSubarray([...planted], { minLength: 1 }), patternLines, async (chosen, extra) => {
        const lines = [...extra, ...chosen.map((p) => p.text)];
        const pkg = tempPackage();
        const exempt = pkg.write(RULES_RELATIVE, onePerLine(lines));
        const found = await pkg.scan(exempt);

        expect(exemptRuleViolations(found, exempt)).toEqual([]);
        for (const item of chosen) {
          const line = lines.indexOf(item.text) + 1;
          expect(
            found.some((v) => v.path === exempt && v.rule === item.rule && v.line === line),
          ).toBe(true);
        }

        pkg.cleanup();
        open.splice(open.indexOf(pkg), 1);
      }),
    );
  });

  it("the Rules_File content is exempt at its own path and reported as a copy under another name or folder", async () => {
    const content = readFileSync(RULES_FILE_PATH, "utf8");
    const pkg = tempPackage();
    const exempt = pkg.write(RULES_RELATIVE, content);
    const renamed = pkg.write("src/scan/rulesCopy.ts", content);
    const moved = pkg.write(path.join("other", RULES_RELATIVE), content);
    const found = await pkg.scan(exempt);

    expect(exemptRuleViolations(found, exempt)).toEqual([]);
    for (const file of [renamed, moved]) {
      const reported = exemptRuleViolations(found, file);
      expect(reported.some((v) => v.rule === "step-count" && v.line > 0)).toBe(true);
      expect(reported.some((v) => v.rule === "pronoun" && v.line > 0)).toBe(true);
    }
  });

  it("reports the same text in a test file path", async () => {
    const text = onePerLine([...pronounSamples(), ...stepPhraseSamples()]);
    const pkg = tempPackage();
    const exempt = pkg.write(RULES_RELATIVE, text);
    const testFile = pkg.write("test/sample.test.ts", text);
    const found = await pkg.scan(exempt);

    expect(exemptRuleViolations(found, exempt)).toEqual([]);
    const reported = exemptRuleViolations(found, testFile);
    expect(new Set(reported.map((v) => v.rule))).toEqual(EXEMPT_RULES);
  });
});
