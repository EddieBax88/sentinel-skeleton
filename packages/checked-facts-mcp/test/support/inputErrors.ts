import { REASONS } from "../../src/io/errors";

// Test helper: reads and writes the two shapes of an input error text. Reasons
// come from REASONS of src/io/errors.ts and are never typed again here.

export type InputErrorLine = { reason: string; parameter: string };

export type ParsedInputError = {
  shape: "sdk" | "package";
  lines: InputErrorLine[];
};

const SDK_PREFIX = "MCP error -32602: Input validation error: Invalid arguments for tool ";
const SDK_PATTERN = /^(?:MCP error -?\d+: )?Input validation error: Invalid arguments for tool [a-z_]+: /;
const PACKAGE_PREFIX = "input error: ";
const KNOWN_REASONS: ReadonlySet<string> = new Set<string>(Object.values(REASONS));

/** The exact text the SDK builds: one `<reason> at <parameter>` line per issue. */
export function expectedSdkText(tool: string, lines: readonly InputErrorLine[]): string {
  return `${SDK_PREFIX}${tool}: ${lines.map((line) => `${line.reason} at ${line.parameter}`).join("\n")}`;
}

/** The exact text of the package shape: one clause per distinct parameter, first reason kept, in first-seen order. */
export function expectedPackageText(lines: readonly InputErrorLine[]): string {
  const seen = new Set<string>();
  const clauses: string[] = [];
  for (const line of lines) {
    if (seen.has(line.parameter)) continue;
    seen.add(line.parameter);
    clauses.push(`field ${line.parameter}: ${line.reason}`);
  }
  return `${PACKAGE_PREFIX}${clauses.join("; ")}`;
}

/** Reads either shape. Returns null for any other text, and for a reason that is not in the fixed set. */
export function parseInputError(text: string): ParsedInputError | null {
  if (text.startsWith(PACKAGE_PREFIX)) {
    const lines: InputErrorLine[] = [];
    for (const clause of text.slice(PACKAGE_PREFIX.length).split("; ")) {
      const match = /^field (.+?): (.+)$/.exec(clause);
      if (match === null || !KNOWN_REASONS.has(match[2])) return null;
      lines.push({ parameter: match[1], reason: match[2] });
    }
    return { shape: "package", lines };
  }
  const prefix = SDK_PATTERN.exec(text);
  if (prefix === null) return null;
  const lines: InputErrorLine[] = [];
  for (const line of text.slice(prefix[0].length).split("\n")) {
    const at = line.lastIndexOf(" at ");
    if (at < 0) return null;
    const reason = line.slice(0, at);
    if (!KNOWN_REASONS.has(reason)) return null;
    lines.push({ reason, parameter: line.slice(at + 4) });
  }
  return { shape: "sdk", lines };
}
