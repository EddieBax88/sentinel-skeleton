// @vitest-environment node
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { APP_ROOT } from "../support/files";

// Guard MU-G5 (G-F and G-G). Validates: Requirements 2.1, 2.5, 2.7
// bookMarkers.ts and what it imports read no clock, store, DOM, or random source and start no timer.
// The rung hosts call useRungSweep at most once, start no timer, and hold no hook for the markers.
// Planted cases: a temporary model file with Date.now(); one with setInterval; a copy of RungPanel.tsx
// with a second useRungSweep call.

const BANNED_IMPORT = /^(?:react|react-dom)(?:\/|$)|(?:^|\/)(?:ui|providers|storage|clock|timer)(?:\/|$|\.)/;
const BANNED_USE: Array<[string, RegExp]> = [
  ["Date", /\bDate\b/],
  ["Math.random", /\bMath\s*\.\s*random\b/],
  ["localStorage", /\blocalStorage\b/],
  ["sessionStorage", /\bsessionStorage\b/],
  ["document", /\bdocument\b/],
  ["window", /\bwindow\b/],
  ["setTimeout", /\bsetTimeout\b/],
  ["setInterval", /\bsetInterval\b/],
  ["requestAnimationFrame", /\brequestAnimationFrame\b/],
];

const strip = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

/** Offences of a model file and of every relative module it imports for its values. */
export function purityProblems(entry: string, root: string): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  const visit = (file: string): void => {
    if (seen.has(file)) return;
    seen.add(file);
    const src = strip(readFileSync(file, "utf8"));
    const here = relative(root, file);
    for (const m of src.matchAll(/\bimport\s+(type\s+)?(?:[^"';]*?\sfrom\s+)?["']([^"']+)["']/g)) {
      const typeOnly = m[1] !== undefined;
      const spec = m[2]!;
      if (!typeOnly && BANNED_IMPORT.test(spec)) problems.push(`${here}: imports ${spec}`);
      if (typeOnly || !spec.startsWith(".")) continue;
      const base = resolve(dirname(file), spec);
      const target = [`${base}.ts`, `${base}.tsx`].find((c) => existsSync(c));
      if (target) visit(target);
    }
    for (const [what, re] of BANNED_USE) if (re.test(src)) problems.push(`${here}: uses ${what}`);
  };
  visit(entry);
  return problems;
}

/** Offences of a host file: more than one useRungSweep call, a timer, or a hook that holds the markers. */
export function hostProblems(name: string, text: string): string[] {
  const src = strip(text);
  const problems: string[] = [];
  const sweeps = (src.match(/\buseRungSweep\s*\(/g) ?? []).length;
  if (sweeps > 1) problems.push(`${name}: calls useRungSweep ${sweeps} times`);
  for (const t of ["setTimeout", "setInterval", "requestAnimationFrame"]) if (new RegExp(`\\b${t}\\b`).test(src)) problems.push(`${name}: uses ${t}`);
  for (const m of src.matchAll(/\buse[A-Z]\w*\s*\(([^;]*)/g)) {
    if (/\b(?:bookMarkers|BookMap)\b/.test(m[1]!)) problems.push(`${name}: a hook holds the markers`);
  }
  return problems;
}

const LOGIC = join(APP_ROOT, "src", "logic", "bookMarkers.ts");
const HOSTS = ["RungPanel.tsx", "GuidedScreen.tsx"].map((f) => join(APP_ROOT, "src", "ui", f));
const temps: string[] = [];
afterEach(() => {
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true });
});
const tempFile = (name: string, text: string) => {
  const dir = mkdtempSync(join(tmpdir(), "mu-g5-"));
  temps.push(dir);
  writeFileSync(join(dir, name), text);
  return { dir, file: join(dir, name) };
};

describe("MU-G5: the Book map adds no state, timer, or second sweep", () => {
  it("bookMarkers.ts is pure", () => {
    expect(existsSync(LOGIC)).toBe(true);
    expect(purityProblems(LOGIC, APP_ROOT)).toEqual([]);
  });

  it("the rung hosts call useRungSweep at most once, start no timer, and hold no hook for the markers", () => {
    for (const f of HOSTS) expect(hostProblems(relative(APP_ROOT, f), readFileSync(f, "utf8"))).toEqual([]);
  });

  it("names a planted model file that calls Date.now() (planted case)", () => {
    const { dir, file } = tempFile("bookMarkers.ts", "export const stamp = (): number => Date.now();\n");
    expect(purityProblems(file, dir)).toEqual(["bookMarkers.ts: uses Date"]);
  });

  it("names a planted model file that starts an interval (planted case)", () => {
    const { dir, file } = tempFile("bookMarkers.ts", "export const go = () => setInterval(() => {}, 150);\n");
    expect(purityProblems(file, dir)).toEqual(["bookMarkers.ts: uses setInterval"]);
  });

  it("names a planted host with a second useRungSweep call (planted case)", () => {
    const real = readFileSync(HOSTS[0]!, "utf8");
    const planted = real.replace(/(const swept = useRungSweep\([^;]*;)/, "$1\n  const again = useRungSweep(input, { ticker: clock, reducedMotion });");
    expect(planted).not.toBe(real);
    expect(hostProblems("RungPanel.tsx", planted)).toEqual(["RungPanel.tsx: calls useRungSweep 2 times"]);
    expect(hostProblems("x.tsx", "const m = useMemo(() => bookMarkers(contacts, frame), [frame]);")).toEqual(["x.tsx: a hook holds the markers"]);
  });
});
