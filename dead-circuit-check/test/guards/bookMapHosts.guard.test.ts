// @vitest-environment node
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { APP_ROOT, read, sourceFiles } from "../support/files";

// Guard DU-G6 (G-L). Validates: Requirement 3.2
// Only RungPanel.tsx imports @sentinel/book-map (with the types of bookMarkers.ts), and only
// TrailPanel.tsx passes bookMap to it. Planted case: a copy of StepEndScreen.tsx that passes bookMap.

type Src = { name: string; text: string };

const passesBookMap = (text: string): boolean =>
  [...text.matchAll(/<RungPanel\b/g)].some((m) => /\bbookMap\b/.test(text.slice(m.index!, text.indexOf("/>", m.index!))));

export function hostProblems(files: readonly Src[]): string[] {
  const out: string[] = [];
  for (const { name, text } of files) {
    if (/from\s+["']@sentinel\/book-map["']/.test(text) && !name.endsWith("ui/RungPanel.tsx") && !name.endsWith("logic/bookMarkers.ts")) {
      out.push(`${name}: imports @sentinel/book-map`);
    }
    if (passesBookMap(text) && !name.endsWith("ui/TrailPanel.tsx")) out.push(`${name}: passes bookMap`);
  }
  return out;
}

const files = (): Src[] =>
  sourceFiles()
    .filter((f) => /\.tsx?$/.test(f))
    .map((f) => ({ name: relative(APP_ROOT, f).split("\\").join("/"), text: read(f) }));

describe("DU-G6: only the Live calculator shows the Book map", () => {
  it("holds in the app source", () => {
    expect(hostProblems(files())).toEqual([]);
    expect(files().some((f) => f.name.endsWith("ui/TrailPanel.tsx") && passesBookMap(f.text))).toBe(true);
  });

  it("names a planted StepEndScreen.tsx that passes bookMap (planted case)", () => {
    const real = read(join(APP_ROOT, "src", "ui", "StepEndScreen.tsx"));
    const planted = real.includes("<RungPanel") ? real.replace(/<RungPanel\b/, "<RungPanel bookMap") : `${real}\nconst x = <RungPanel bookMap model={m} sweepId={null} />;\n`;
    expect(hostProblems([{ name: "src/ui/StepEndScreen.tsx", text: planted }])).toEqual(["src/ui/StepEndScreen.tsx: passes bookMap"]);
  });
});
