// @vitest-environment node
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { APP_ROOT, read, sourceFiles } from "../support/files";

// Guard G15. Validates: Requirement 4.11
// text-primary and border-primary appear only on links, and on the one primary action button.
// Headings and selected choices use ink. The focus ring (outline-primary) is not limited.
// Planted case: a temporary component with <h1 className="text-primary">.

const PRIMARY = /(?<![\w-])(?:text-primary-text|text-primary|border-primary)(?![\w-])/g;

export interface PrimaryUse {
  file: string;
  tag: string;
}

/** Every use of text-primary, text-primary-text, or border-primary, with the tag it sits on. */
export function primaryUses(files: ReadonlyArray<{ name: string; text: string }>): PrimaryUse[] {
  const uses: PrimaryUse[] = [];
  for (const { name, text } of files) {
    for (const m of text.matchAll(PRIMARY)) {
      const before = text.slice(0, m.index);
      const open = before.search(/<[A-Za-z][\w.]*[^<]*$/);
      const tag = open < 0 ? "(none)" : (/^<([A-Za-z][\w.]*)/.exec(before.slice(open))?.[1] ?? "(none)");
      uses.push({ file: name, tag });
    }
  }
  return uses;
}

/** Offences: a use on anything but a link or a button, and more than one button. Names the offender. */
export function primaryProblems(files: ReadonlyArray<{ name: string; text: string }>): string[] {
  const uses = primaryUses(files);
  const problems = uses
    .filter((u) => u.tag !== "a" && u.tag !== "button")
    .map((u) => `${u.file}: primary color on <${u.tag}>`);
  const buttons = new Set(uses.filter((u) => u.tag === "button").map((u) => u.file));
  if (buttons.size > 1) problems.push(`more than one primary action button: ${[...buttons].join(", ")}`);
  return problems;
}

const appFiles = () =>
  sourceFiles()
    .filter((f) => /\.tsx$/.test(f))
    .map((f) => ({ name: relative(APP_ROOT, f), text: read(f) }));

describe("G15 primary color use", () => {
  it("is on links and the one primary action button only", () => {
    const files = appFiles();
    expect(files.length).toBeGreaterThan(10);
    const problems = primaryProblems(files);
    expect(problems, problems.join("; ")).toEqual([]);
    const uses = primaryUses(files);
    expect(uses.some((u) => u.tag === "a")).toBe(true);
    expect(uses.filter((u) => u.tag === "button")).toHaveLength(1);
  });

  it("headings and selected choices carry ink", () => {
    for (const f of ["RadioChoice.tsx", "PresetButtons.tsx"]) {
      const text = read(join(APP_ROOT, "src", "ui", f));
      expect(text, f).toContain("border-ink");
      expect(text, f).not.toMatch(PRIMARY);
    }
    expect(read(join(APP_ROOT, "src", "ui", "Shell.tsx"))).toMatch(/<h1 className="[^"]*text-ink/);
  });

  it("names a planted component with a primary heading (planted case)", () => {
    const planted = { name: "src/ui/Planted.tsx", text: 'export const P = () => <h1 className="text-primary">x</h1>;\n' };
    expect(primaryProblems([...appFiles(), planted])).toEqual(["src/ui/Planted.tsx: primary color on <h1>"]);
  });

  it("names a second primary action button", () => {
    const planted = { name: "src/ui/Planted.tsx", text: '<button type="button" className="border-primary">x</button>\n' };
    expect(primaryProblems([...appFiles(), planted]).join("\n")).toContain("more than one primary action button");
  });
});
