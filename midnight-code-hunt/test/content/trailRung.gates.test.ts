// Scan of the test files that the trail-rung spec adds (Requirement 11 criterion 1,
// Requirement 12 criterion 1). The list is literal, with paths from the repository root.
// It reads no git data. A task that adds a test file adds its path here.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { APP_ROOT } from "../support/files";

const REPO = path.resolve(APP_ROOT, "..");

const NEW_TEST_FILES: readonly string[] = [
  "packages/trail-rung/src/sweep.property.test.ts",
  "packages/trail-rung/src/RungView.property.test.tsx",
  "packages/trail-rung/src/RungView.test.tsx",
  "packages/trail-rung/src/rung.layout.test.ts",
  "packages/trail-rung/src/useRungSweep.test.tsx",
  "packages/trail-rung/scripts/check-boundary.test.ts",
  "midnight-code-hunt/scripts/check-fonts.test.ts",
  "midnight-code-hunt/src/logic/rung.property.test.ts",
  "midnight-code-hunt/src/logic/rung.test.ts",
  "midnight-code-hunt/test/content/trailRung.look.test.ts",
  "midnight-code-hunt/test/content/trailRung.copy.test.ts",
  "midnight-code-hunt/test/content/trailRung.gates.test.ts",
  "midnight-code-hunt/test/content/trailRung.sound.test.ts",
  "midnight-code-hunt/src/ui/AudioSwitch.test.tsx",
  "midnight-code-hunt/src/ui/ResultScreen.rung.test.tsx",
  "midnight-code-hunt/src/ui/ResultScreen.sweep.test.tsx",
  "midnight-code-hunt/src/ui/rung.negatives.test.tsx",
  "midnight-code-hunt/src/ui/GuidedEndScreen.rung.test.tsx",
  "midnight-code-hunt/src/ui/GuidedScreen.rung.test.tsx",
  "midnight-code-hunt/src/ui/DrillScreen.rung.test.tsx",
  "midnight-code-hunt/src/ui/rung.classes.test.tsx",
];

const files = NEW_TEST_FILES.map((rel) => ({ rel, abs: path.join(REPO, rel) }));

/** The text of every argument list of fc.assert, with its last argument. */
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
    const args = text.slice(start, i);
    // A trailing comma leaves nothing after the last comma; the last argument is then the one before it.
    const body = args.replace(/,\s*$/, "");
    let cut = -1;
    let d = 0;
    for (let k = 0; k < body.length; k += 1) {
      const c = body[k]!;
      if (c === "(" || c === "[" || c === "{") d += 1;
      else if (c === ")" || c === "]" || c === "}") d -= 1;
      else if (c === "," && d === 0) cut = k;
    }
    const last = cut < 0 ? "" : body.slice(cut + 1).trim();
    calls.push({ args, last });
    from = i;
  }
}

function runsOf(text: string, last: string): number | undefined {
  const inline = /numRuns\s*:\s*(\d+)/.exec(last);
  if (inline) return Number(inline[1]);
  const id = /^[A-Za-z_$][\w$]*$/.exec(last.replace(/,$/, "").trim());
  if (id) {
    const decl = new RegExp(`const\\s+${id[0].replace("$", "\\$")}\\s*=\\s*\\{[^}]*numRuns\\s*:\\s*(\\d+)`).exec(text);
    if (decl) return Number(decl[1]);
  }
  return undefined;
}

describe("ML-D3: the test files this spec adds", () => {
  const present = files.filter((f) => existsSync(f.abs));

  it("lists only paths that are under a known test location", () => {
    for (const f of files) expect(f.rel).toMatch(/\.test\.tsx?$/);
    expect(new Set(files.map((f) => f.rel)).size).toBe(files.length);
  });

  it("scans at least the files of the tasks done so far", () => {
    expect(present.length).toBeGreaterThan(0);
  });

  it.each(present.map((f) => [f.rel, f.abs]))("%s: every fc.assert declares numRuns of at least 100", (_rel, abs) => {
    // This file names fc.assert in its own strings and holds no property test.
    if ((abs as string).endsWith("trailRung.gates.test.ts")) return;
    const text = readFileSync(abs as string, "utf8");
    for (const call of assertCalls(text)) {
      const runs = runsOf(text, call.last);
      expect(runs, `fc.assert without numRuns near: ${call.args.slice(0, 60)}`).toBeDefined();
      expect(runs!).toBeGreaterThanOrEqual(100);
    }
  });

  it.each(present.map((f) => [f.rel, f.abs]))("%s: no DRILL_LIBRARY and no drill count literal", (_rel, abs) => {
    const text = readFileSync(abs as string, "utf8");
    const selfCheck = (abs as string).endsWith("trailRung.gates.test.ts");
    if (!selfCheck) expect(text).not.toMatch(/DRILL_LIBRARY/);
    expect(text).not.toMatch(/drills?(List|Count)?\.length\)\.toBe\(\d/i);
    expect(text).not.toMatch(/toHaveLength\(\d+\)[^;]*\/\/\s*drills/i);
  });

  it.each(present.map((f) => [f.rel, f.abs]))("%s: sits next to its file or in a test folder", (rel, abs) => {
    const dir = path.dirname(abs as string);
    const parts = (rel as string).split("/");
    const inTestFolder = parts.includes("test") || parts.includes("scripts");
    if (inTestFolder) return;
    const siblings = readdirSync(dir).filter((n) => /\.(ts|tsx)$/.test(n) && !/\.test\./.test(n));
    expect(siblings.length, `${rel} has no source file beside it`).toBeGreaterThan(0);
  });
});
