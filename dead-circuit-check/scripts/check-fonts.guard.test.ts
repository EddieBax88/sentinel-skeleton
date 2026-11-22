// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { run } from "./check-fonts.mjs";

// Guard G09. Validates: Requirement 4.8
// Planted cases: a dist with a remote font address, and a dist with no .woff2 file.

const roots: string[] = [];

function makeDist(files: Record<string, string>): string {
  const root = mkdtempSync(path.join(tmpdir(), "g09-"));
  roots.push(root);
  mkdirSync(path.join(root, "dist", "assets"), { recursive: true });
  for (const [name, text] of Object.entries(files)) {
    writeFileSync(path.join(root, "dist", "assets", name), text);
  }
  return root;
}

afterEach(() => {
  while (roots.length) rmSync(roots.pop() as string, { recursive: true, force: true });
});

describe("G09 check-fonts guard", () => {
  it("passes a dist with a local .woff2 and no remote address (paired clean case)", () => {
    const root = makeDist({
      "a.woff2": "x",
      "a.css": "@font-face{src:url(./a.woff2)}",
    });
    const lines: string[] = [];
    expect(run(root, (l: string) => lines.push(l))).toBe(0);
    expect(lines).toEqual([]);
  });

  it("fails on a remote font address in a url(...)", () => {
    const root = makeDist({
      "a.woff2": "x",
      "a.css": "@font-face{src:url(https://fonts.example.test/a.woff2)}",
    });
    const lines: string[] = [];
    expect(run(root, (l: string) => lines.push(l))).toBe(1);
    expect(lines.join("\n")).toContain("font address found");
  });

  it("fails on a dist with no .woff2 file", () => {
    const root = makeDist({ "a.css": "body{margin:0}" });
    const lines: string[] = [];
    expect(run(root, (l: string) => lines.push(l))).toBe(1);
    expect(lines.join("\n")).toContain("no .woff2 file under dist");
  });
});
