// Feature: checked-facts-mcp, T-extract
// Validates: Requirements 18.3, 18.6, 18.7
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { extractBannedEntries, isBannedHeadingLine, readBannedEntries } from "../src/scan/banned";
import { bannedEntryPattern, numberBeforeStepPattern, pronounPattern } from "../src/scan/contentRules";
import {
  STEERING_PATH,
  bannedEntries,
  dataSamples,
  makeTempPackage,
  onePerLine,
  pronounSamples,
  stepPhraseSamples,
  steeringText,
} from "./support/violations";

const TEST_FOLDER = fileURLToPath(new URL("./", import.meta.url));

function testFiles(folder: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const full = path.join(folder, entry.name);
    if (entry.isDirectory()) found.push(...testFiles(full));
    else if (entry.isFile()) found.push(full);
  }
  return found;
}

describe("banned-entry extractor (T-extract)", () => {
  it("returns at least one entry", () => {
    expect(bannedEntries().length).toBeGreaterThan(0);
  });

  it("returns only entries that appear in the steering file text", () => {
    const text = steeringText().toLowerCase();
    for (const entry of bannedEntries()) {
      expect(text).toContain(entry.toLowerCase());
    }
  });

  it("returns at least as many entries as an independent count of heading lines", () => {
    // Independent count: numbered rules whose bold heading starts with a
    // prohibition that carries a quoted phrase or a name list.
    const independent = steeringText()
      .split(/\r?\n/)
      .filter((line) => /^\s*\d+\.\s+\*\*Never (?:say|use the)\b/.test(line)).length;
    expect(independent).toBeGreaterThan(0);
    expect(bannedEntries().length).toBeGreaterThanOrEqual(independent);
  });

  it("reads the same entries from the file as from its text", async () => {
    const read = await readBannedEntries(STEERING_PATH);
    expect(read.ok).toBe(true);
    if (read.ok) expect(read.entries).toEqual(extractBannedEntries(steeringText()));
  });

  it("recognizes a heading line only when it starts a banned-entry rule", () => {
    const lines = steeringText().split(/\r?\n/);
    expect(lines.some((line) => isBannedHeadingLine(line))).toBe(true);
  });
});

describe("run-time violating text", () => {
  it("is reported by the scan in a non-exempt file, by rule identifier", async () => {
    const pkg = makeTempPackage();
    try {
      const file = pkg.write("notes.md", onePerLine([...stepPhraseSamples(), ...pronounSamples(), ...bannedEntries()]));
      const found = await pkg.scan();
      const rules = new Set(found.filter((v) => v.path === file).map((v) => v.rule));
      expect(rules.has("step-count")).toBe(true);
      expect(rules.has("pronoun")).toBe(true);
      expect(rules.has("banned-word")).toBe(true);
    } finally {
      pkg.cleanup();
    }
  });

  it("reports a data string, a citation-shaped token, and a decimal number", async () => {
    const pkg = makeTempPackage();
    try {
      const samples = await dataSamples();
      const file = pkg.write("notes.md", onePerLine([samples.dataString, samples.citation, samples.decimal]));
      const found = await pkg.scan();
      const rules = new Set(found.filter((v) => v.path === file).map((v) => v.rule));
      expect(rules.has("data-string")).toBe(true);
      expect(rules.has("citation-token")).toBe(true);
      expect(rules.has("decimal-number")).toBe(true);
    } finally {
      pkg.cleanup();
    }
  });

  it("reports nothing for an empty package folder", async () => {
    const pkg = makeTempPackage();
    try {
      pkg.write("plain.md", "plain text with nothing to report\n");
      expect(await pkg.scan()).toEqual([]);
    } finally {
      pkg.cleanup();
    }
  });
});

describe("no violating literal in a test file", () => {
  it("holds no pronoun, step phrase, or extracted banned entry", () => {
    const patterns: { label: string; pattern: RegExp }[] = [
      { label: "step-count", pattern: numberBeforeStepPattern() },
      { label: "pronoun", pattern: pronounPattern() },
      ...bannedEntries().map((entry) => ({ label: "banned-word", pattern: bannedEntryPattern(entry) })),
    ];
    const hits: string[] = [];
    for (const file of testFiles(TEST_FOLDER)) {
      const text = readFileSync(file, "utf8");
      for (const { label, pattern } of patterns) {
        for (const match of text.matchAll(pattern)) {
          hits.push(`${path.relative(TEST_FOLDER, file)}: ${label}: ${match[0]}`);
        }
      }
    }
    expect(hits).toEqual([]);
  });
});
