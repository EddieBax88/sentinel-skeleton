// Tests for scripts/check-fonts.mjs, and the repository checks of the font files.
// Requirements (trail-rung): 7.5, 7.6, 7.7, 7.8, 12.13. Reads no git data.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { sourceFiles, walkFiles } from "../test/support/files";
import { run } from "./check-fonts.mjs";

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO = path.resolve(APP, "..");
let root: string;

function put(rel: string, text: string | Buffer): string {
  const full = path.join(root, rel);
  mkdirSync(path.dirname(full), { recursive: true });
  writeFileSync(full, text);
  return full;
}

function check(): { code: number; output: string } {
  const lines: string[] = [];
  const code = run(root, (line: string) => lines.push(line)) as number;
  return { code, output: lines.join("\n") };
}

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), "check-fonts-"));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("check-fonts on a dist folder", () => {
  it("passes a clean dist that holds a .woff2 file", () => {
    put("dist/index.html", "<html></html>");
    put("dist/assets/app.css", "@font-face{src:url(./font-a.woff2) format('woff2')}");
    put("dist/assets/font-a.woff2", Buffer.from([1, 2, 3]));
    expect(check()).toEqual({ code: 0, output: "" });
  });

  it("fails and names the file when a font address starts with http", () => {
    put("dist/assets/font-a.woff2", Buffer.from([1]));
    const css = put("dist/assets/app.css", "@font-face{src:url(https://fonts.example.test/a.woff2)}");
    const result = check();
    expect(result.code).toBe(1);
    expect(result.output).toContain(css);
  });

  it("fails on a font file address held by a script", () => {
    put("dist/assets/font-a.woff2", Buffer.from([1]));
    const js = put("dist/assets/app.js", 'const f="http://example.test/x/b.woff";');
    const result = check();
    expect(result.code).toBe(1);
    expect(result.output).toContain(js);
  });

  it("does not take an XML namespace string in a script for a font address", () => {
    put("dist/assets/font-a.woff2", Buffer.from([1]));
    put("dist/assets/app.js", 'const ns="http://www.w3.org/2000/svg";');
    expect(check().code).toBe(0);
  });

  it("fails when dist holds no .woff2 file, and when dist is missing", () => {
    put("dist/index.html", "<html></html>");
    put("dist/assets/font-a.woff", Buffer.from([1]));
    expect(check().code).toBe(1);
    rmSync(path.join(root, "dist"), { recursive: true });
    expect(check().code).toBe(1);
  });
});

function installedPackage(name: string): string {
  let dir = path.dirname(fileURLToPath(import.meta.url));
  for (;;) {
    const candidate = path.join(dir, "node_modules", "@fontsource", name);
    if (existsSync(candidate)) return candidate;
    const parent = path.dirname(dir);
    if (parent === dir) throw new Error(`@fontsource/${name} is not installed`);
    dir = parent;
  }
}

const unixLines = (text: string): string => text.replace(/\r\n/g, "\n");

describe("repository font checks", () => {
  const packages = [
    { name: "barlow-condensed", title: "Barlow Condensed" },
    { name: "ibm-plex-mono", title: "IBM Plex Mono" },
    { name: "big-shoulders-stencil-display", title: "Big Shoulders Stencil Display" },
  ];

  it("keeps THIRD_PARTY_LICENSES at the root with each font, its version, and its installed LICENSE text word for word", () => {
    const file = path.join(REPO, "THIRD_PARTY_LICENSES");
    expect(existsSync(file)).toBe(true);
    const text = unixLines(readFileSync(file, "utf8"));
    for (const p of packages) {
      expect(text).toContain(`${p.title}, version 5.3.0 (@fontsource/${p.name})`);
      const license = unixLines(readFileSync(path.join(installedPackage(p.name), "LICENSE"), "utf8"));
      expect(license.length).toBeGreaterThan(1000);
      expect(text).toContain(license);
    }
  });

  it("holds no font file and no license file under any src folder", () => {
    for (const dir of [path.join(APP, "src"), path.join(REPO, "packages", "trail-rung", "src"), path.join(REPO, "packages", "book-map", "src")]) {
      for (const f of walkFiles(dir)) {
        expect(f).not.toMatch(/\.(woff2?|ttf|otf|eot)$/i);
        expect(path.basename(f)).not.toMatch(/^(LICENSE|THIRD_PARTY_LICENSES|OFL)/i);
      }
    }
  });

  it("holds no font address in any src file", () => {
    for (const f of sourceFiles()) {
      const text = readFileSync(f, "utf8");
      expect(text, f).not.toMatch(/url\(\s*['"]?\s*(?:https?:)?\/\//i);
      expect(text, f).not.toMatch(/https?:\/\/[^\s'"()<>]*\.(?:woff2?|ttf|otf)\b/i);
    }
  });

  it("imports the four font files from the app entry, before the stylesheet", () => {
    const main = readFileSync(path.join(APP, "src", "main.tsx"), "utf8");
    const order = [
      "@fontsource/barlow-condensed/latin-600.css",
      "@fontsource/barlow-condensed/latin-700.css",
      "@fontsource/ibm-plex-mono/latin-500.css",
      "@fontsource/big-shoulders-stencil-display/latin-800",
      "./styles/index.css",
    ].map((s) => main.indexOf(`"${s}"`));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("pins the three font packages and the workspace package to exact versions and lists no other font package", () => {
    const pkg = JSON.parse(readFileSync(path.join(APP, "package.json"), "utf8")) as {
      dependencies: Record<string, string>;
    };
    expect(pkg.dependencies["@fontsource/barlow-condensed"]).toBe("5.3.0");
    expect(pkg.dependencies["@fontsource/ibm-plex-mono"]).toBe("5.3.0");
    expect(pkg.dependencies["@fontsource/big-shoulders-stencil-display"]).toBe("5.3.0");
    expect(pkg.dependencies["@sentinel/trail-rung"]).toBe("0.1.0");
    for (const name of Object.keys(pkg.dependencies)) {
      if (/font/i.test(name)) expect([
          "@fontsource/barlow-condensed",
          "@fontsource/ibm-plex-mono",
          "@fontsource/big-shoulders-stencil-display",
        ]).toContain(name);
    }
    for (const version of Object.values(pkg.dependencies)) expect(version).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
