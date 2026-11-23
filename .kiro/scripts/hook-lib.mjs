// Pure helpers shared by the hook scripts. They run no process and read no file.

// git must sit at a command position: the start, or after ; & | ( or a new line.
// Flags may sit between "git" and the subcommand.
const GIT_RE =
  /(?:^|[;&|(\n])\s*(?:[A-Za-z_][A-Za-z0-9_]*=\S*\s+)*git(?:\s+-\S+(?:\s+[^-\s]\S*)?)*\s+(?:commit|push)(?=$|[\s;&|)])/;

// Takes the output of "git status --porcelain --untracked-files=all".
// Never trim the text or a line: " M path" starts with a space.
export function pathsFromPorcelain(text) {
  const seen = new Set();
  const paths = [];
  for (const line of String(text).split(/\r?\n/)) {
    if (line.length < 4) continue;
    let p = line.slice(3);
    const arrow = p.lastIndexOf(" -> ");
    if (arrow !== -1) p = p.slice(arrow + 4);
    if (p.length >= 2 && p.startsWith('"') && p.endsWith('"')) {
      p = p.slice(1, -1);
    }
    if (p.length === 0 || seen.has(p)) continue;
    seen.add(p);
    paths.push(p);
  }
  return paths;
}

// Takes the JSON text a hook receives on stdin. True only for a git commit or
// git push command held in tool_input.
export function isCommitOrPush(stdinText) {
  let data;
  try {
    data = JSON.parse(stdinText);
  } catch {
    return false;
  }
  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    return false;
  }
  if (!Object.prototype.hasOwnProperty.call(data, "tool_input")) return false;
  const input = data.tool_input;
  let commands = [];
  if (typeof input === "string") {
    commands = [input];
  } else if (input !== null && typeof input === "object") {
    commands = Object.values(input).filter((v) => typeof v === "string");
  }
  return commands.some((c) => GIT_RE.test(c));
}

const APPS = ["midnight-code-hunt", "dead-circuit-check"];

// Takes changed paths (relative to the repo root) and returns the ordered,
// de-duplicated list of steps to run. cwd is relative to the repo root.
export function planChecks(paths) {
  const steps = [];
  const keys = new Set();
  const add = (cwd, command) => {
    const key = cwd + "\n" + command;
    if (keys.has(key)) return;
    keys.add(key);
    steps.push({ cwd, command });
  };
  const under = (prefix) => paths.some((p) => p.startsWith(prefix + "/"));

  const core = under("packages/skeleton-core");
  const rung = under("packages/trail-rung");

  // i
  if (core) add("packages/skeleton-core", "npm test");
  // ii
  if (rung) add("packages/trail-rung", "npm run verify");
  // iii
  if (core || rung) {
    for (const app of APPS) {
      add(app, "npm run typecheck");
      add(app, "npm test");
    }
  } else {
    // iv
    for (const app of APPS) {
      if (under(app)) {
        add(app, "npm run typecheck");
        add(app, "npx vitest --run --changed --passWithNoTests");
      }
    }
  }
  // v
  if (
    under("packages/checked-facts-mcp") ||
    paths.includes(".kiro/steering/nec-rules.md")
  ) {
    add("packages/checked-facts-mcp", "npm test");
    add("packages/checked-facts-mcp", "npm run check:source");
  }
  // vi
  if (under(".kiro/scripts")) {
    add(".", "node --test .kiro/scripts/hook-lib.test.mjs");
  }
  return steps;
}
