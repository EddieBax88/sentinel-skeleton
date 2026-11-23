// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { APP_ROOT, read, walkFiles } from "../support/files";

// Guard G10. Validates: Requirement 10.6
// No source file names AudioContext, webkitAudioContext, new Audio, HTMLAudioElement, or an audio file extension.
// Planted case: a temporary source file with new AudioContext().

const SOUND: Array<[string, RegExp]> = [
  ["AudioContext", /\bAudioContext\b/],
  ["webkitAudioContext", /\bwebkitAudioContext\b/],
  ["new Audio", /\bnew\s+Audio\b/],
  ["HTMLAudioElement", /\bHTMLAudioElement\b/],
  ["audio file extension", /\.(?:mp3|wav|ogg|oga|m4a|aac|flac|opus)\b/i],
];
const AUDIO_FILE = /\.(?:mp3|wav|ogg|oga|m4a|aac|flac|opus)$/i;

/** Returns "<file>:<line> <what>" for each sound reference or audio file under `dir`. */
export function soundHits(dir: string): string[] {
  const hits: string[] = [];
  for (const file of walkFiles(dir)) {
    const rel = relative(dir, file);
    if (AUDIO_FILE.test(file)) hits.push(`${rel}: audio file`);
    if (!/\.(?:tsx?|jsx?|css|html|mjs)$/.test(file) || /\.test\.[cm]?[jt]sx?$/.test(file)) continue;
    read(file)
      .split("\n")
      .forEach((line, i) => {
        for (const [what, re] of SOUND) if (re.test(line)) hits.push(`${rel}:${i + 1} ${what}`);
      });
  }
  return hits;
}

const temps: string[] = [];
afterEach(() => {
  while (temps.length) rmSync(temps.pop() as string, { recursive: true, force: true });
});

describe("G10 no sound code", () => {
  it("src and index.html name no sound code", () => {
    const hits = soundHits(join(APP_ROOT, "src"));
    expect(hits, hits.join("; ")).toEqual([]);
    const html = read(join(APP_ROOT, "index.html"));
    for (const [what, re] of SOUND) expect(html, what).not.toMatch(re);
  });

  it("names a planted temporary source file with new AudioContext() (planted case)", () => {
    const dir = mkdtempSync(join(tmpdir(), "g10-"));
    temps.push(dir);
    mkdirSync(join(dir, "ui"));
    writeFileSync(join(dir, "ui", "Planted.ts"), "export const ctx = new AudioContext();\n");
    expect(soundHits(dir)).toEqual(["ui/Planted.ts:1 AudioContext"]);
  });

  it("names the other sound forms and an audio file", () => {
    const dir = mkdtempSync(join(tmpdir(), "g10-"));
    temps.push(dir);
    writeFileSync(join(dir, "a.ts"), "const a = new Audio('x');\nlet e: HTMLAudioElement;\nconst w = webkitAudioContext;\nconst u = 'beep.mp3';\n");
    writeFileSync(join(dir, "beep.wav"), "x");
    const hits = soundHits(dir);
    for (const want of ["a.ts:1 new Audio", "a.ts:2 HTMLAudioElement", "a.ts:3 webkitAudioContext", "a.ts:4 audio file extension", "beep.wav: audio file"]) {
      expect(hits).toContain(want);
    }
  });
});
