import { z } from "zod";
import { analyzeText, READING_LIMITS } from "../../../../dead-circuit-check/test/support/readingLevel";
import { checkReadingLevelInput } from "../contracts/inputs";
import { STATUS, VERDICT_FAIL, VERDICT_PASS } from "../contracts/names";
import type { ReadingLevelOutput, Verdict } from "../contracts/outputs";
import { InputError, problemsFromZod } from "../io/errors";

const inputSchema = z.object(checkReadingLevelInput);

function verdictFor(measured: number, limit: number): Verdict {
  return { measured, limit, verdict: measured <= limit ? VERDICT_PASS : VERDICT_FAIL };
}

/**
 * Measure a block of text with the repository's reading-level rule. Counts,
 * average sentence length, and grade come from `analyzeText`. Each verdict is
 * `measured <= limit` against the shared `READING_LIMITS`. Text with no
 * sentence or word measures 0 for both and passes both.
 */
export function checkReadingLevelTool(args: unknown): ReadingLevelOutput {
  const source = typeof args === "object" && args !== null ? args : {};
  const parsed = inputSchema.safeParse(source);
  if (!parsed.success) throw new InputError(problemsFromZod(parsed.error));

  const stats = analyzeText(parsed.data.text);
  return {
    status: STATUS.measured,
    sentences: stats.sentences,
    words: stats.words,
    syllables: stats.syllables,
    averageSentenceLength: verdictFor(stats.averageSentenceLength, READING_LIMITS.maxAverageSentenceLength),
    grade: verdictFor(stats.grade, READING_LIMITS.maxGrade),
  };
}
