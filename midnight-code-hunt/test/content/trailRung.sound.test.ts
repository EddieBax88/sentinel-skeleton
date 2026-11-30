// Requirement 4 criteria 5 and 15 (trail-rung spec): Web Audio only, no stored sound, no other motion.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { APP_ROOT, read, sourceFiles, walkFiles } from "../support/files";

const PACKAGE_SRC = path.join(APP_ROOT, "..", "packages", "trail-rung", "src");
const isTest = (f: string) => /\.test\.[cm]?[jt]sx?$/.test(f);
const packageFiles = walkFiles(PACKAGE_SRC).filter((f) => !isTest(f));
const appFiles = sourceFiles();
const soundCues = path.join(APP_ROOT, "src", "logic", "soundCues.ts");

describe("MU-D20: sound", () => {
  it("makes no Audio element and imports no audio file", () => {
    for (const f of [...appFiles, ...packageFiles]) {
      const text = read(f);
      expect(text, f).not.toMatch(/new\s+Audio\s*\(/);
      expect(text, f).not.toMatch(/["'][^"']*\.(mp3|wav|ogg|m4a|aac|flac|opus|webm)["']/i);
      expect(text, f).not.toMatch(/<audio\b|HTMLAudioElement/);
    }
  });

  it("uses no fetch-style word in the sound code", () => {
    const sound = [soundCues, path.join(APP_ROOT, "src", "ui", "SoundProvider.tsx"), path.join(APP_ROOT, "src", "ui", "SoundSwitch.tsx")];
    for (const f of sound) expect(read(f), f).not.toMatch(/\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\b/);
  });

  it("keeps Web Audio inside soundCues.ts", () => {
    for (const f of [...appFiles, ...packageFiles]) {
      if (f === soundCues) continue;
      expect(read(f), f).not.toMatch(/\b(AudioContext|webkitAudioContext|OscillatorNode|createOscillator)\b/);
    }
    expect(read(soundCues)).toMatch(/AudioContext/);
  });

  it("stores nothing about sound", () => {
    for (const f of [soundCues, path.join(APP_ROOT, "src", "ui", "SoundProvider.tsx"), path.join(APP_ROOT, "src", "ui", "SoundSwitch.tsx")]) {
      expect(read(f), f).not.toMatch(/localStorage|sessionStorage|document\.cookie|indexedDB/);
    }
  });
});

describe("MU-D20: the sweep is the only motion", () => {
  it("declares no keyframes, animation, or transition in any stylesheet except the reduced-motion block and the two motions the founder approved on Nov 29, 2026", () => {
    const sheets = [
      ...appFiles.filter((f) => f.endsWith(".css")),
      ...packageFiles.filter((f) => f.endsWith(".css")),
    ];
    const appSheet = path.join(APP_ROOT, "src", "styles", "index.css");
    for (const f of sheets) {
      let text = read(f);
      // The reduced-motion block may switch both off.
      text = text.replace(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*\}\s*$/, "");
      if (f === appSheet) {
        // The approved motions: Ghost Voltage's one bob, and the lights-on fade.
        text = text
          .replace(/@keyframes mch-bob \{[\s\S]*?\n\}/, "")
          .replace(/animation:\s*mch-bob 0\.9s ease-out 1;/, "")
          .replace(/transition:\s*opacity 1\.4s ease-out;/, "");
      }
      expect(text, f).not.toMatch(/@keyframes|\banimation(-[a-z]+)?\s*:|\btransition(-[a-z]+)?\s*:/);
    }
  });

  it("loops nothing", () => {
    const sheets = [
      ...appFiles.filter((f) => f.endsWith(".css")),
      ...packageFiles.filter((f) => f.endsWith(".css")),
    ];
    for (const f of sheets) expect(read(f), f).not.toMatch(/\binfinite\b/);
  });

  it("uses no animation or transition utility class in any component", () => {
    for (const f of appFiles.filter((x) => /\.tsx$/.test(x))) {
      expect(read(f), f).not.toMatch(/\banimate-[a-z]|\btransition(-[a-z]+)?\b|\bduration-\d|\bease-/);
    }
  });

  it("drives the sweep from the injected time source only", () => {
    for (const f of packageFiles) {
      // The injected source is declared as `setInterval(...)` in an interface and called as `ticker.setInterval`.
      const text = read(f).replace(/^\s*setInterval\(.*$/gm, "").replace(/\bticker\.setInterval\b/g, "");
      expect(text, f).not.toMatch(/\b(setTimeout|setInterval|requestAnimationFrame|Date\.now|performance\.now)\b/);
    }
    const hook = readFileSync(path.join(PACKAGE_SRC, "useRungSweep.ts"), "utf8");
    expect(hook).toContain("ticker.setInterval");
  });

  it("keeps the reduced-motion rule of index.css", () => {
    const css = read(path.join(APP_ROOT, "src", "styles", "index.css"));
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce[\s\S]*animation:\s*none[\s\S]*transition:\s*none/);
  });
});
