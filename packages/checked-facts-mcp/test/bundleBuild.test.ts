// Feature: checked-facts-mcp, T-bundle-build
// Validates: build on absent dist, failure reporting, no rebuild of an existing dist
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { checkBundles, formatFinding, runAppBuild } from "../src/bundle/checkBundles";

let root: string;
let rootUrl: URL;

function makeApp(name: string, buildScript: string | null): string {
  const dir = join(root, name);
  mkdirSync(dir, { recursive: true });
  const scripts = buildScript === null ? {} : { build: buildScript };
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name, version: "0.0.0", scripts }));
  return dir;
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "checked-facts-bundle-"));
  rootUrl = new URL(`${pathToFileURL(root).href}/`);
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("bundle build on absent dist", () => {
  it("builds an app with no dist before scanning it", () => {
    const dir = makeApp("fake-app", null);
    const built: string[] = [];
    const findings = checkBundles({
      repoRootUrl: rootUrl,
      apps: ["fake-app"],
      markers: ["MARKER-ONE"],
      build: (appDir) => {
        built.push(appDir);
        mkdirSync(join(appDir, "dist"));
        writeFileSync(join(appDir, "dist", "index.js"), "clean output");
        return null;
      },
    });
    expect(built).toEqual([`${dir}/`]);
    expect(findings).toEqual([]);
  });

  it("scans what the build produced", () => {
    makeApp("fake-app", null);
    const findings = checkBundles({
      repoRootUrl: rootUrl,
      apps: ["fake-app"],
      markers: ["MARKER-ONE"],
      build: (appDir) => {
        mkdirSync(join(appDir, "dist"));
        writeFileSync(join(appDir, "dist", "index.js"), "has MARKER-ONE inside");
        return null;
      },
    });
    expect(findings).toEqual([
      { app: "fake-app", kind: "marker", file: "dist/index.js", marker: "MARKER-ONE" },
    ]);
  });

  it("reports build failed naming the app when the build fails", () => {
    makeApp("broken-app", null);
    const findings = checkBundles({
      repoRootUrl: rootUrl,
      apps: ["broken-app"],
      markers: ["MARKER-ONE"],
      build: () => "exit code 1",
    });
    expect(findings).toHaveLength(1);
    expect(findings[0]?.kind).toBe("build failed");
    expect(findings[0]?.app).toBe("broken-app");
    const text = formatFinding(findings[0]!);
    expect(text).toContain("build failed");
    expect(text).toContain("broken-app");
  });

  it("keeps checking other apps after one build fails", () => {
    makeApp("broken-app", null);
    makeApp("good-app", null);
    const findings = checkBundles({
      repoRootUrl: rootUrl,
      apps: ["broken-app", "good-app"],
      markers: ["MARKER-ONE"],
      build: (appDir) => {
        if (appDir.includes("broken-app")) return "exit code 2";
        mkdirSync(join(appDir, "dist"));
        writeFileSync(join(appDir, "dist", "a.txt"), "fine");
        return null;
      },
    });
    expect(findings.map((f) => [f.app, f.kind])).toEqual([["broken-app", "build failed"]]);
  });

  it("does not rebuild an existing dist", () => {
    const dir = makeApp("built-app", null);
    mkdirSync(join(dir, "dist"));
    writeFileSync(join(dir, "dist", "index.js"), "already here");
    let calls = 0;
    const findings = checkBundles({
      repoRootUrl: rootUrl,
      apps: ["built-app"],
      markers: ["MARKER-ONE"],
      build: () => {
        calls += 1;
        return null;
      },
    });
    expect(calls).toBe(0);
    expect(findings).toEqual([]);
  });

  it("runs a real build script in the app folder when dist is absent", () => {
    const script = `node -e "require('fs').mkdirSync('dist');require('fs').writeFileSync('dist/out.js','built')"`;
    const dir = makeApp("script-app", script);
    const failure = runAppBuild(dir);
    expect(failure).toBeNull();
    expect(readFileSync(join(dir, "dist", "out.js"), "utf8")).toBe("built");
  });

  it("reports a failing real build script as a failure reason", () => {
    const dir = makeApp("failing-app", `node -e "process.exit(3)"`);
    const failure = runAppBuild(dir);
    expect(failure).not.toBeNull();
    expect(existsSync(join(dir, "dist"))).toBe(false);
    const findings = checkBundles({
      repoRootUrl: rootUrl,
      apps: ["failing-app"],
      markers: ["MARKER-ONE"],
      build: runAppBuild,
    });
    expect(findings[0]?.kind).toBe("build failed");
    expect(findings[0]?.app).toBe("failing-app");
  });
});
