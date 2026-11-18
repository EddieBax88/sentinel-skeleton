// Feature: checked-facts-mcp, T-pkg, T-readme, T-apps
// Validates: Requirements 1.1, 1.4, 1.10, 16.1, 16.3, 17.7, 17.8, 19.1, 19.2, 19.3
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { TOOL_NAME_LIST } from "../src/contracts/names";

const pkgDir = resolve(fileURLToPath(new URL("..", import.meta.url)));
const repoRoot = resolve(pkgDir, "..", "..");
const SDK = "@modelcontextprotocol/sdk";
const DEP_FIELDS = ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"] as const;

type Pkg = {
  name?: string;
  engines?: { node?: string };
  scripts?: Record<string, string>;
  [field: string]: unknown;
};

const readJson = (path: string): Pkg => JSON.parse(readFileSync(path, "utf8")) as Pkg;
const depsOf = (pkg: Pkg, field: string): Record<string, string> =>
  (pkg[field] ?? {}) as Record<string, string>;

const rootPkg = readJson(join(repoRoot, "package.json")) as Pkg & { workspaces: string[] };
const thisPkg = readJson(join(pkgDir, "package.json"));

/** Resolves the root workspace globs (a trailing /* or a plain folder) to package.json files. */
function workspacePackageFiles(): string[] {
  const files: string[] = [];
  for (const entry of rootPkg.workspaces) {
    if (entry.endsWith("/*")) {
      const base = join(repoRoot, entry.slice(0, -2));
      for (const child of readdirSync(base)) {
        const file = join(base, child, "package.json");
        if (existsSync(file)) files.push(file);
      }
    } else {
      files.push(join(repoRoot, entry, "package.json"));
    }
  }
  return files;
}

describe("T-pkg: package manifest", () => {
  const manifests = workspacePackageFiles().map((file) => ({ file, pkg: readJson(file) }));

  it("has a name that no other workspace package uses", () => {
    expect(thisPkg.name).toBeTruthy();
    const same = manifests.filter((m) => m.pkg.name === thisPkg.name);
    expect(same.map((m) => m.file)).toEqual([join(pkgDir, "package.json")]);
  });

  it("declares the SDK in this package only, in dependencies, on major 1 and below major 2", () => {
    const holders = manifests
      .filter((m) => DEP_FIELDS.some((f) => SDK in depsOf(m.pkg, f)))
      .map((m) => m.file);
    expect(holders).toEqual([join(pkgDir, "package.json")]);
    for (const field of DEP_FIELDS) {
      if (field !== "dependencies") expect(depsOf(thisPkg, field)[SDK]).toBeUndefined();
    }
    const range = depsOf(thisPkg, "dependencies")[SDK];
    expect(range).toBeDefined();
    // Every version the range names must be a 1.x.y version; no range may reach major 2.
    const versions = range!.match(/\d+\.\d+\.\d+/g) ?? [];
    expect(versions.length).toBeGreaterThan(0);
    for (const v of versions) expect(v.split(".")[0]).toBe("1");
    expect(range).not.toMatch(/[<>]=?\s*[2-9]|\*|\bx\b|\|\||latest/);
    expect(range).toMatch(/^[\^~=]?\s*1\.\d+\.\d+$/);
  });

  it("lists tsx, zod, and the SDK in dependencies", () => {
    const deps = depsOf(thisPkg, "dependencies");
    for (const name of ["tsx", "zod", SDK]) expect(deps[name]).toBeTruthy();
  });

  it("sets engines.node to exactly >=20.6", () => {
    expect(thisPkg.engines?.node).toBe(">=20.6");
  });

  it("runs verify as typecheck, test, check:source, check:bundle, each script once", () => {
    const scripts = thisPkg.scripts ?? {};
    const steps = (scripts.verify ?? "").split("&&").map((s) => s.trim());
    expect(steps).toEqual([
      "npm run typecheck",
      "npm run test",
      "npm run check:source",
      "npm run check:bundle",
    ]);
    for (const step of steps) expect(scripts[step.replace("npm run ", "")]).toBeTruthy();
    expect(new Set(steps).size).toBe(steps.length);
  });
});

describe("T-readme: README content", () => {
  const readme = readFileSync(join(pkgDir, "README.md"), "utf8");
  const workspace = `--workspace ${thisPkg.name}`;

  it("lists all eight registered tool names", () => {
    expect(TOOL_NAME_LIST).toHaveLength(8);
    for (const name of TOOL_NAME_LIST) expect(readme).toContain(`\`${name}\``);
  });

  it("gives the single-run test command and each check command", () => {
    expect(thisPkg.scripts?.test).toBe("vitest --run");
    expect(readme).toContain(`\`npm run test ${workspace}\``);
    for (const script of ["typecheck", "check:source", "check:bundle", "verify"]) {
      expect(readme).toContain(`\`npm run ${script} ${workspace}\``);
    }
  });

  it("names the mcp.json entry and the start command", () => {
    expect(readme).toContain("mcp.json");
    expect(readme).toContain("checked-facts");
    expect(readme).toContain("node packages/checked-facts-mcp/bin/start.mjs");
  });

  it("states that absent or refused subjects return the not-in-data result", () => {
    expect(readme).toMatch(/absent from the checked data returns the not-in-checked-data result/);
    expect(readme).toMatch(/refuses/);
    expect(readme).toContain("not_in_checked_data");
  });
});

describe("T-apps: the apps do not reach this package or the SDK", () => {
  const apps = ["midnight-code-hunt", "dead-circuit-check"].map((d) => join(repoRoot, d));

  function sourceFiles(dir: string): string[] {
    const out: string[] = [];
    for (const name of readdirSync(dir)) {
      if (name === "node_modules" || name === "dist" || name.startsWith(".")) continue;
      const full = join(dir, name);
      if (statSync(full).isDirectory()) out.push(...sourceFiles(full));
      else if (/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(name)) out.push(full);
    }
    return out;
  }

  const specifiers = (text: string): string[] => {
    const found: string[] = [];
    const re = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)["']([^"']+)["']/g;
    for (let m = re.exec(text); m !== null; m = re.exec(text)) found.push(m[1]!);
    return found;
  };

  for (const app of apps) {
    const label = app.split(sep).pop()!;

    it(`${label}: package.json lists neither in any dependency field`, () => {
      const pkg = readJson(join(app, "package.json"));
      for (const field of DEP_FIELDS) {
        const deps = depsOf(pkg, field);
        expect(deps[thisPkg.name!]).toBeUndefined();
        expect(Object.keys(deps).filter((k) => k === SDK || k.startsWith(`${SDK}/`))).toEqual([]);
      }
    });

    it(`${label}: no source import resolves to this package or the SDK`, () => {
      const offenders: string[] = [];
      for (const file of sourceFiles(app)) {
        for (const spec of specifiers(readFileSync(file, "utf8"))) {
          const bare = spec === SDK || spec.startsWith(`${SDK}/`) || spec === thisPkg.name || spec.startsWith(`${thisPkg.name}/`);
          const intoPkg = spec.startsWith(".") && (resolve(dirname(file), spec) + sep).startsWith(pkgDir + sep);
          if (bare || intoPkg) offenders.push(`${file}: ${spec}`);
        }
      }
      expect(offenders).toEqual([]);
    });
  }
});
