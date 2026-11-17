// Feature: checked-facts-mcp, Property 12: Reading-level measures equal the shared rule
// Validates: Requirement 12 criteria one to four
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { STATUS, TOOL_NAMES, VERDICT_FAIL, VERDICT_PASS } from "../../src/contracts/names";
import { analyzeText, READING_LIMITS } from "../../../../dead-circuit-check/test/support/readingLevel";
import { startServer, useSessionCleanup } from "../support/mcpClient";
import { assertProperty } from "../support/settings";

useSessionCleanup();

const MAX_LENGTH = 20000;

type Answer = {
  status: string;
  sentences: number;
  words: number;
  syllables: number;
  averageSentenceLength: { measured: number; limit: number; verdict: string };
  grade: { measured: number; limit: number; verdict: string };
};

const arbWord = fc.stringMatching(/^[A-Za-z]{1,12}$/);
const arbSentence = fc
  .tuple(fc.array(arbWord, { minLength: 0, maxLength: 40 }), fc.constantFrom(".", "!", "?"))
  .map(([words, mark]) => `${words.join(" ")}${mark}`);

/** Sentence-like text, so both verdicts see passes and fails. */
const arbProse = fc.array(arbSentence, { minLength: 1, maxLength: 60 }).map((parts) => parts.join(" "));

/** Free text, including punctuation-only and no-word text. */
const arbFree = fc.string({ unit: "binary", minLength: 1, maxLength: 300 });

const arbText = fc
  .oneof(arbProse, arbFree, fc.constantFrom(".", "?! ...", "123", "'-'", "e"))
  .map((text) => text.slice(0, MAX_LENGTH))
  .filter((text) => text.trim() !== "");

describe("Property 12: reading-level measures equal the shared rule", () => {
  it("returns analyzeText's measures and limit-based verdicts", async () => {
    const session = await startServer({ reportTiming: false });
    try {
      await assertProperty(
        fc.asyncProperty(arbText, async (text) => {
          const outcome = await session.callTool(TOOL_NAMES.checkReadingLevel, { text });
          expect(outcome.isError).toBe(false);
          const answer = JSON.parse(outcome.text) as Answer;
          const stats = analyzeText(text);

          expect(answer.status).toBe(STATUS.measured);
          expect(answer.sentences).toBe(stats.sentences);
          expect(answer.words).toBe(stats.words);
          expect(answer.syllables).toBe(stats.syllables);

          expect(answer.averageSentenceLength.measured).toBe(stats.averageSentenceLength);
          expect(answer.averageSentenceLength.limit).toBe(READING_LIMITS.maxAverageSentenceLength);
          expect(answer.averageSentenceLength.verdict).toBe(
            stats.averageSentenceLength <= READING_LIMITS.maxAverageSentenceLength ? VERDICT_PASS : VERDICT_FAIL,
          );
          expect(answer.grade.measured).toBe(stats.grade);
          expect(answer.grade.limit).toBe(READING_LIMITS.maxGrade);
          expect(answer.grade.verdict).toBe(stats.grade <= READING_LIMITS.maxGrade ? VERDICT_PASS : VERDICT_FAIL);

          if (stats.sentences === 0 || stats.words === 0) {
            expect(answer.averageSentenceLength.measured).toBe(0);
            expect(answer.grade.measured).toBe(0);
            expect(answer.averageSentenceLength.verdict).toBe(VERDICT_PASS);
            expect(answer.grade.verdict).toBe(VERDICT_PASS);
          }
        }),
      );
    } finally {
      await session.close();
    }
  }, 300_000);

  it("accepts text at the maximum length", async () => {
    const session = await startServer({ reportTiming: false });
    try {
      const text = "a".repeat(MAX_LENGTH);
      const answer = (await session.callJson(TOOL_NAMES.checkReadingLevel, { text })) as Answer;
      const stats = analyzeText(text);
      expect(answer.words).toBe(stats.words);
      expect(answer.syllables).toBe(stats.syllables);
    } finally {
      await session.close();
    }
  }, 60_000);
});
