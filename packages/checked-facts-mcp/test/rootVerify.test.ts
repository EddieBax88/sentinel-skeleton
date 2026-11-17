// @vitest-environment node
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";

// T-rootverify. Validates: Requirements 16.5, 16.6, and the next requirement in that group
const rootPkgPath = fileURLToPath(new URL("../../../package.json", import.meta.url));
const rootPkg = JSON.parse(readFileSync(rootPkgPath, "utf8")) as {
  workspaces: string[];
  scripts: Record<string, string>;
};

const tempDirs: string[] = [];

function writeMarker(name: string): string {
  return `node -e "require('fs').writeFileSync('../${name}.marker','ran')"`;
}

function makeWorkspace(failing: boolean): string {
  const dir = mkdtempSync(join(tmpdir(), "root-verify-cfm-"));
  tempDirs.push(dir);
  writeFileSync(
    join(dir, "package.json"),
    JSON.stringify({
      name: "tmp-root",
      private: true,
      workspaces: ["pkgs/*"],
      scripts: { verify: rootPkg.scripts.verify },
    }),
  );
  const pkgs: Array<[string, string]> = [
    ["alpha-failing", `${writeMarker("alpha")} && node -e "process.exit(${failing ? 1 : 0})"`],
    ["beta-next", writeMarker("beta")],
  ];
  for (const [name, verify] of pkgs) {
    mkdirSync(join(dir, "pkgs", name), { recursive: true });
    writeFileSync(
      join(dir, "pkgs", name, "package.json"),
      JSON.stringify({ name, version: "0.0.0", private: true, scripts: { verify } }),
    );
  }
  return dir;
}

function runRootVerify(cwd: string) {
  return spawnSync("npm", ["run", "verify"], {
    cwd,
    encoding: "utf8",
    timeout: 60_000,
    env: { ...process.env, npm_config_offline: "true", npm_config_audit: "false" },
  });
}

afterAll(() => {
  for (const d of tempDirs) rmSync(d, { recursive: true, force: true });
});

describe("root verify propagation (T-rootverify)", () => {
  it("keeps the root verify script string unchanged", () => {
    expect(rootPkg.workspaces).toContain("packages/*");
    expect(rootPkg.scripts.verify).toBe("npm run verify --workspaces --if-present");
  });

  it("failing package: non-zero exit, next package still runs, failing package named on stderr", () => {
    const dir = makeWorkspace(true);
    const result = runRootVerify(dir);
    expect(result.status).not.toBe(0);
    expect(existsSync(join(dir, "pkgs", "alpha.marker"))).toBe(true);
    expect(existsSync(join(dir, "pkgs", "beta.marker"))).toBe(true);
    expect(result.stderr).toContain("alpha-failing");
  }, 70_000);

  it("exits zero when every package passes", () => {
    const dir = makeWorkspace(false);
    const result = runRootVerify(dir);
    expect(result.status).toBe(0);
    expect(existsSync(join(dir, "pkgs", "beta.marker"))).toBe(true);
  }, 70_000);
});
