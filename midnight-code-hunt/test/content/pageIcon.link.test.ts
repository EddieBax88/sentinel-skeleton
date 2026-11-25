// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { APP_ROOT, read } from "../support/files";
import { iconLinkProblems } from "../support/pageIcon";

// Guard MU-G10 (G-M). Validates: Requirements 7.2, 7.3
// index.html has one <link rel="icon" type="image/svg+xml"> whose href is a path with one leading
// slash and names a file of public.
// Planted cases: a link to a file that is not there; a link with href="//example.invalid/i.svg".

const temps: string[] = [];
afterEach(() => {
  while (temps.length) rmSync(temps.pop() as string, { recursive: true, force: true });
});

function plantedPublic(): string {
  const dir = mkdtempSync(join(tmpdir(), "mu-g10-"));
  temps.push(dir);
  mkdirSync(join(dir, "public"));
  writeFileSync(join(dir, "public", "icon.svg"), "<svg/>\n");
  return join(dir, "public");
}

const page = (href: string) =>
  `<head>\n<link rel="icon" type="image/svg+xml" href="${href}" />\n</head>\n`;

describe("MU-G10: the page names its icon", () => {
  it("holds for index.html and public", () => {
    const problems = iconLinkProblems(read(join(APP_ROOT, "index.html")), join(APP_ROOT, "public"));
    expect(problems, problems.join("; ")).toEqual([]);
  });

  it("names a link to a file that is not there (planted case)", () => {
    expect(iconLinkProblems(page("/missing.svg"), plantedPublic())).toEqual([
      "index.html: icon href /missing.svg names no file of public",
    ]);
  });

  it("names a link to another host (planted case)", () => {
    expect(iconLinkProblems(page("//example.invalid/i.svg"), plantedPublic())).toEqual([
      "index.html: icon href //example.invalid/i.svg is not a path with one leading slash",
    ]);
  });

  it("passes the planted page with a link to its file", () => {
    expect(iconLinkProblems(page("/icon.svg"), plantedPublic())).toEqual([]);
  });
});
