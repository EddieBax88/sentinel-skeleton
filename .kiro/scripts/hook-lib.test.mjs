import { test } from "node:test";
import assert from "node:assert";
import {
  pathsFromPorcelain,
  isCommitOrPush,
  planChecks,
} from "./hook-lib.mjs";

const CORE_TEST = { cwd: "packages/skeleton-core", command: "npm test" };
const RUNG_VERIFY = { cwd: "packages/trail-rung", command: "npm run verify" };
const APP_FULL = [
  { cwd: "midnight-code-hunt", command: "npm run typecheck" },
  { cwd: "midnight-code-hunt", command: "npm test" },
  { cwd: "dead-circuit-check", command: "npm run typecheck" },
  { cwd: "dead-circuit-check", command: "npm test" },
];
const MCP_STEPS = [
  { cwd: "packages/checked-facts-mcp", command: "npm test" },
  { cwd: "packages/checked-facts-mcp", command: "npm run check:source" },
];
const SCRIPT_TEST = {
  cwd: ".",
  command: "node --test .kiro/scripts/hook-lib.test.mjs",
};

// planChecks

test("planChecks rule i: skeleton-core path runs its tests, then both app suites", () => {
  assert.deepStrictEqual(planChecks(["packages/skeleton-core/src/index.ts"]), [
    CORE_TEST,
    ...APP_FULL,
  ]);
});

test("planChecks rule ii: trail-rung path runs its verify, then both app suites", () => {
  assert.deepStrictEqual(planChecks(["packages/trail-rung/src/Rung.tsx"]), [
    RUNG_VERIFY,
    ...APP_FULL,
  ]);
});

test("planChecks rule iii: both shared packages give each app suite once", () => {
  assert.deepStrictEqual(
    planChecks([
      "packages/skeleton-core/src/a.ts",
      "packages/trail-rung/src/b.tsx",
      "midnight-code-hunt/src/App.tsx",
    ]),
    [CORE_TEST, RUNG_VERIFY, ...APP_FULL],
  );
});

test("planChecks rule iv: app paths run typecheck and changed-only tests, app by app", () => {
  assert.deepStrictEqual(
    planChecks(["dead-circuit-check/src/App.tsx", "midnight-code-hunt/src/a.ts"]),
    [
      { cwd: "midnight-code-hunt", command: "npm run typecheck" },
      {
        cwd: "midnight-code-hunt",
        command: "npx vitest --run --changed --passWithNoTests",
      },
      { cwd: "dead-circuit-check", command: "npm run typecheck" },
      {
        cwd: "dead-circuit-check",
        command: "npx vitest --run --changed --passWithNoTests",
      },
    ],
  );
});

test("planChecks rule v: checked-facts-mcp path or nec-rules.md runs its tests and source scan", () => {
  assert.deepStrictEqual(
    planChecks(["packages/checked-facts-mcp/src/scan/cli.ts"]),
    MCP_STEPS,
  );
  assert.deepStrictEqual(planChecks([".kiro/steering/nec-rules.md"]), MCP_STEPS);
});

test("planChecks rule vi: a path under .kiro/scripts runs the hook-lib tests from the root", () => {
  assert.deepStrictEqual(planChecks([".kiro/scripts/commit-gate.mjs"]), [
    SCRIPT_TEST,
  ]);
});

test("planChecks: an unrelated path gives no step", () => {
  assert.deepStrictEqual(
    planChecks(["README.md", "docs/kiro/hooks-and-steering.md", ".kiro/steering/tech.md"]),
    [],
  );
});

test("planChecks: an empty list gives an empty list", () => {
  assert.deepStrictEqual(planChecks([]), []);
});

// pathsFromPorcelain

test("pathsFromPorcelain: a first line that starts with a space keeps its full path", () => {
  assert.deepStrictEqual(
    pathsFromPorcelain(" M midnight-code-hunt/src/app.tsx\n"),
    ["midnight-code-hunt/src/app.tsx"],
  );
});

test("pathsFromPorcelain: a rename line gives the new path", () => {
  assert.deepStrictEqual(pathsFromPorcelain("R  old/name.ts -> new/name.ts\n"), [
    "new/name.ts",
  ]);
});

test("pathsFromPorcelain: a repeated path appears once", () => {
  assert.deepStrictEqual(pathsFromPorcelain("?? a/b.ts\n M a/b.ts\n M c.ts\n"), [
    "a/b.ts",
    "c.ts",
  ]);
});

// isCommitOrPush

const call = (command) => JSON.stringify({ tool_input: { command } });

test("isCommitOrPush true: git commit -m x", () => {
  assert.strictEqual(isCommitOrPush(call("git commit -m x")), true);
});

test("isCommitOrPush true: cd a && git push origin b", () => {
  assert.strictEqual(isCommitOrPush(call("cd a && git push origin b")), true);
});

test("isCommitOrPush true: git -C repo commit -m x", () => {
  assert.strictEqual(isCommitOrPush(call("git -C repo commit -m x")), true);
});

test("isCommitOrPush true: git --no-pager push", () => {
  assert.strictEqual(isCommitOrPush(call("git --no-pager push")), true);
});

test("isCommitOrPush false: git status", () => {
  assert.strictEqual(isCommitOrPush(call("git status")), false);
});

test("isCommitOrPush false: git stash push", () => {
  assert.strictEqual(isCommitOrPush(call("git stash push")), false);
});

test("isCommitOrPush false: git commit-tree x", () => {
  assert.strictEqual(isCommitOrPush(call("git commit-tree x")), false);
});

test('isCommitOrPush false: grep -r "git commit" .', () => {
  assert.strictEqual(isCommitOrPush(call('grep -r "git commit" .')), false);
});

test("isCommitOrPush false: git commit text inside an echoed JSON string piped to node", () => {
  assert.strictEqual(
    isCommitOrPush(
      call(
        `echo '{"tool_input":{"command":"git commit -m test"}}' | node x.mjs`,
      ),
    ),
    false,
  );
});

test("isCommitOrPush false: a sentence that only mentions git commit", () => {
  assert.strictEqual(isCommitOrPush(call("run git commit now")), false);
});

test("isCommitOrPush false: stdin text that is not JSON", () => {
  assert.strictEqual(isCommitOrPush("git commit -m x"), false);
});
