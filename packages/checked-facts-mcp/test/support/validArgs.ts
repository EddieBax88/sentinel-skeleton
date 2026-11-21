import * as fc from "fast-check";
import { ALLOWED_LEVELS } from "@sentinel/skeleton-core";
import { TOOL_NAMES } from "../../src/contracts/names";
import { fieldSpecs } from "./arbitraries";
import { storedNames, type CalcEntry, type OracleData } from "./oracle";

// Test helper: one valid argument object for each of the eight tools, built from
// the data at run time, and the shared builders of the key tests. No data value
// is typed here.

export type ToolCase = {
  tool: string;
  /** The declared parameters, as the published tool list names them. */
  parameters: readonly string[];
  /** Arguments the server accepts without an input error. */
  valid: Record<string, unknown>;
};

/** Fields the calculator accepts as input: the first choice of each select, the smallest number of each range, an empty text. */
export function validFieldsFor(entry: CalcEntry): Record<string, string | number> {
  const fields: Record<string, string | number> = {};
  for (const spec of fieldSpecs(entry)) {
    if (spec.type === "select") fields[spec.name] = spec.options[0];
    else if (spec.type === "number") fields[spec.name] = Math.max(0, spec.range?.min ?? 0);
    else fields[spec.name] = "";
  }
  return fields;
}

/** A trail the server accepts as input. The levels come from the core package. */
export function validTrail(): Record<string, unknown> {
  return { keyword: "k", legs: [[{ level: ALLOWED_LEVELS[0], value: "v" }]] };
}

export function toolCases(data: OracleData): ToolCase[] {
  const entry = data.calculators[0];
  if (entry === undefined) throw new Error("the data holds no calculator");
  const calcId = entry.dataSet.calcId;
  const name = storedNames(data, true)[0];
  if (name === undefined) throw new Error("the data holds no checked name");
  return [
    { tool: TOOL_NAMES.listCalculators, parameters: [], valid: {} },
    { tool: TOOL_NAMES.getCheckedValue, parameters: ["calcId", "key"], valid: { calcId, key: "" } },
    { tool: TOOL_NAMES.runCalculator, parameters: ["calcId", "fields"], valid: { calcId, fields: validFieldsFor(entry) } },
    { tool: TOOL_NAMES.checkName, parameters: ["name", "edition"], valid: { name } },
    { tool: TOOL_NAMES.validateCodeTrail, parameters: ["trail"], valid: { trail: validTrail() } },
    { tool: TOOL_NAMES.validateDataSet, parameters: ["calcId", "target"], valid: { calcId } },
    { tool: TOOL_NAMES.checkReadingLevel, parameters: ["text"], valid: { text: "A short plain sentence." } },
    { tool: TOOL_NAMES.checkTerm, parameters: ["term"], valid: { term: "plain" } },
  ];
}

/**
 * The object with one more own key, inserted at `index` (clamped to the key count).
 * The key is built with Object.fromEntries, so it is an own property even when it
 * is named __proto__. An object literal with `__proto__:` would set a prototype
 * and hold no own key.
 */
export function withOwnKey(base: Record<string, unknown>, key: string, value: unknown, index: number): Record<string, unknown> {
  const entries = Object.entries(base);
  const at = Math.max(0, Math.min(index, entries.length));
  entries.splice(at, 0, [key, value]);
  return Object.fromEntries(entries);
}

/** A JSON value to place under a key: text, numbers, booleans, null, an array, or a small object that holds no __proto__ key. */
export const arbJsonValue: fc.Arbitrary<unknown> = fc.oneof(
  fc.string({ maxLength: 300 }),
  fc.integer(),
  fc.double({ noNaN: true, noDefaultInfinity: true }),
  fc.boolean(),
  fc.constant(null),
  fc.array(fc.integer(), { maxLength: 3 }),
  fc.dictionary(
    fc.string({ minLength: 1, maxLength: 8 }).filter((key) => key !== "__proto__"),
    fc.integer(),
    { maxKeys: 3 },
  ),
);
