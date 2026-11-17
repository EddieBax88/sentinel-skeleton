// Data token extraction and the token patterns used on package files.
// Nothing here is a data value. The patterns describe shapes only.

/** Plain strings shorter than this are never collected. The floor applies to plain strings only. */
export const STRING_FLOOR = 12;

// Section-number shape: two or more digit groups joined by dots, then any
// number of parenthesized groups holding letters or digits.
const SECTION_SHAPE = String.raw`\d+(?:\.\d+)+(?:\([A-Za-z0-9]+\))*`;
// Table-reference shape: the word for a table, a space, then a section number.
const TABLE_PREFIX = "Table ";

/** Finds whole citation-shaped tokens. A token touching a longer token is not matched. */
export function citationPattern(): RegExp {
  return new RegExp(String.raw`(?<![\w.])(?:${TABLE_PREFIX})?${SECTION_SHAPE}(?![\w(]|\.\d)`, "g");
}

/** Finds whole numbers that have a decimal point. */
export function decimalPattern(): RegExp {
  return /(?<![\w.])\d+\.\d+(?![\w]|\.\d)/g;
}

/** Strips the table word from a table-reference token. A section token is returned unchanged. */
export function innerSection(token: string): string {
  return token.startsWith(TABLE_PREFIX) ? token.slice(TABLE_PREFIX.length) : token;
}

export type DataTokens = {
  readonly strings: ReadonlySet<string>;
  readonly citations: ReadonlySet<string>;
  readonly decimals: ReadonlySet<number>;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

// Same test the app uses for a sourced item (checkedItems in the calculator filter).
function isSourcedItem(node: Record<string, unknown>): boolean {
  return "nfpa_checked" in node || ("value" in node && "source" in node);
}

function collectNumbers(value: unknown, into: Set<number>, seen: WeakSet<object>): void {
  if (typeof value === "number") {
    if (Number.isFinite(value) && !Number.isInteger(value)) into.add(value);
    return;
  }
  if (!isObject(value) || seen.has(value)) return;
  seen.add(value);
  for (const child of Object.values(value)) collectNumbers(child, into, seen);
}

/** Walks exported data and gathers strings, citation-shaped tokens, and decimal value numbers. */
export function collectDataTokens(roots: readonly unknown[]): DataTokens {
  const strings = new Set<string>();
  const citations = new Set<string>();
  const decimals = new Set<number>();
  const seen = new WeakSet<object>();
  const numberSeen = new WeakSet<object>();

  const addCitations = (text: string): void => {
    for (const match of text.matchAll(citationPattern())) {
      citations.add(match[0]);
      citations.add(innerSection(match[0]));
    }
  };

  const walk = (node: unknown): void => {
    if (typeof node === "string") {
      if (node.length >= STRING_FLOOR) strings.add(node);
      addCitations(node);
      return;
    }
    if (!isObject(node) || seen.has(node)) return;
    seen.add(node);
    if (!Array.isArray(node) && isSourcedItem(node) && "value" in node) {
      collectNumbers(node.value, decimals, numberSeen);
    }
    for (const child of Object.values(node)) walk(child);
  };

  for (const root of roots) walk(root);
  return { strings, citations, decimals };
}
