// Checks of the test files the book-map spec adds (guards MU-G11; the same rules as DU-G9).
// Pure text checks; each returns "<file>: <problem>" lines.

/** The argument text and the last argument of every fc.assert call. */
function assertCalls(text: string): { args: string; last: string }[] {
  const calls: { args: string; last: string }[] = [];
  let from = 0;
  for (;;) {
    const at = text.indexOf("fc.assert(", from);
    if (at < 0) return calls;
    let depth = 0;
    let i = at + "fc.assert".length;
    const start = i + 1;
    for (; i < text.length; i += 1) {
      const ch = text[i]!;
      if (ch === "(" || ch === "[" || ch === "{") depth += 1;
      else if (ch === ")" || ch === "]" || ch === "}") {
        depth -= 1;
        if (depth === 0) break;
      }
    }
    const body = text.slice(start, i).replace(/,\s*$/, "");
    let cut = -1;
    let d = 0;
    for (let k = 0; k < body.length; k += 1) {
      const c = body[k]!;
      if (c === "(" || c === "[" || c === "{") d += 1;
      else if (c === ")" || c === "]" || c === "}") d -= 1;
      else if (c === "," && d === 0) cut = k;
    }
    calls.push({ args: body, last: cut < 0 ? "" : body.slice(cut + 1).trim() });
    from = i;
  }
}

function runsOf(text: string, last: string): number | undefined {
  const inline = /numRuns\s*:\s*(\d+)/.exec(last);
  if (inline) return Number(inline[1]);
  const id = /^[A-Za-z_$][\w$]*$/.exec(last.trim());
  if (id) {
    const decl = new RegExp(`const\\s+${id[0].replace("$", "\\$")}\\s*=\\s*\\{[^}]*numRuns\\s*:\\s*(\\d+)`).exec(text);
    if (decl) return Number(decl[1]);
  }
  return undefined;
}

const NUMERIC = /(?:\.toHaveLength\(\s*[1-9]\d*\s*\)|\.length\)\s*\.toBe\(\s*[1-9]\d*\s*\)|\.toEqual\(\s*\[\s*\d)/;
const COLLECTION = /\b(?:markers?|contacts?|rows?|trails?|steps)\b/i;

export interface SpecFile {
  readonly name: string;
  readonly text: string;
}

export function gateProblems(files: readonly SpecFile[], mayReadShipped: readonly string[] = []): string[] {
  const out: string[] = [];
  for (const { name, text } of files) {
    for (const call of assertCalls(text)) {
      const runs = runsOf(text, call.last);
      if (runs === undefined) out.push(`${name}: fc.assert without a numRuns I can read`);
      else if (runs < 100) out.push(`${name}: numRuns ${runs} is below 100`);
    }
    if (/\bDRILL_LIBRARY\b/.test(text) && !mayReadShipped.includes(name)) out.push(`${name}: reads DRILL_LIBRARY`);
    text.split("\n").forEach((line, i) => {
      const at = line.search(NUMERIC);
      if (at >= 0 && COLLECTION.test(line.slice(0, at))) out.push(`${name}:${i + 1}: count literal`);
    });
  }
  return out;
}
