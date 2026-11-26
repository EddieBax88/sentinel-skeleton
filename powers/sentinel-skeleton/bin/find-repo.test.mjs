import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import {
  climb,
  failureMessage,
  findRepo,
  formatLine,
  pointerPath,
  readPointer,
  SERVER_ENTRY,
  writePointer,
} from "./find-repo.mjs";

let base;
let cloneA; // a folder that is a clone
let cloneB; // a second clone, for order checks
let notClone; // a folder that is not a clone
let home;

function makeClone(dir) {
  const entry = path.join(dir, SERVER_ENTRY);
  fs.mkdirSync(path.dirname(entry), { recursive: true });
  fs.writeFileSync(entry, "");
  return fs.realpathSync(dir);
}

before(() => {
  base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "find-repo-test-")));
  cloneA = makeClone(path.join(base, "cloneA"));
  cloneB = makeClone(path.join(base, "cloneB"));
  notClone = path.join(base, "plain", "deep");
  fs.mkdirSync(notClone, { recursive: true });
  home = path.join(base, "home");
  fs.mkdirSync(home);
});

after(() => {
  fs.rmSync(base, { recursive: true, force: true });
});

const noEnv = {};

describe("rule 1: SENTINEL_SKELETON_ROOT", () => {
  it("wins over every other rule when it names a clone", () => {
    writePointer(home, cloneA);
    const got = findRepo({
      env: { SENTINEL_SKELETON_ROOT: cloneB },
      launcherDir: path.join(cloneA, "powers"),
      cwd: cloneA,
      home,
    });
    assert.deepEqual(got, { rule: "env", root: cloneB });
    fs.rmSync(path.join(home, ".config"), { recursive: true, force: true });
  });

  it("fails, and does not try rule 2, when the folder is not a clone", () => {
    fs.mkdirSync(path.join(cloneA, "powers"), { recursive: true });
    const got = findRepo({
      env: { SENTINEL_SKELETON_ROOT: notClone },
      launcherDir: path.join(cloneA, "powers"),
      cwd: cloneA,
      home,
    });
    assert.equal(got.rule, "env");
    assert.equal(got.root, null);
    assert.equal(got.badEnv, notClone);
    const message = failureMessage(got);
    assert.match(message, /SENTINEL_SKELETON_ROOT/);
    assert.ok(message.includes(notClone));
    assert.equal(message.includes("\n"), false);
  });

  it("is skipped when the value is empty", () => {
    const got = findRepo({
      env: { SENTINEL_SKELETON_ROOT: "" },
      launcherDir: cloneA,
      cwd: notClone,
      home,
    });
    assert.deepEqual(got, { rule: "launcher", root: cloneA });
  });
});

describe("rule 2: the launcher place", () => {
  it("finds a clone above the launcher folder", () => {
    const deep = path.join(cloneA, "powers", "x", "bin");
    fs.mkdirSync(deep, { recursive: true });
    assert.deepEqual(findRepo({ env: noEnv, launcherDir: deep, cwd: cloneB, home }), {
      rule: "launcher",
      root: cloneA,
    });
  });
});

describe("rule 3: the start folder", () => {
  it("is used when the launcher is outside a clone", () => {
    const deep = path.join(cloneB, "midnight-code-hunt");
    fs.mkdirSync(deep, { recursive: true });
    assert.deepEqual(findRepo({ env: noEnv, launcherDir: notClone, cwd: deep, home }), {
      rule: "cwd",
      root: cloneB,
    });
  });

  it("comes before rule 4", () => {
    writePointer(home, cloneA);
    const got = findRepo({ env: noEnv, launcherDir: notClone, cwd: cloneB, home });
    assert.deepEqual(got, { rule: "cwd", root: cloneB });
    fs.rmSync(path.join(home, ".config"), { recursive: true, force: true });
  });
});

describe("rule 4: the pointer file", () => {
  it("is used when rules 1 to 3 find nothing", () => {
    const file = writePointer(home, cloneA);
    assert.equal(file, pointerPath(home));
    assert.equal(readPointer(home), cloneA);
    assert.deepEqual(findRepo({ env: noEnv, launcherDir: notClone, cwd: notClone, home }), {
      rule: "pointer",
      root: cloneA,
    });
  });

  it("is ignored when the path in it is not a clone", () => {
    writePointer(home, notClone);
    assert.equal(findRepo({ env: noEnv, launcherDir: notClone, cwd: notClone, home }).rule, "none");
  });
});

describe("no rule finds the clone", () => {
  it("gives rule none and a line that names both fixes", () => {
    fs.rmSync(path.join(home, ".config"), { recursive: true, force: true });
    const got = findRepo({ env: noEnv, launcherDir: notClone, cwd: notClone, home });
    assert.deepEqual(got, { rule: "none", root: null });
    const message = failureMessage(got);
    assert.match(message, /link-repo\.mjs/);
    assert.match(message, /SENTINEL_SKELETON_ROOT/);
    assert.equal(message.includes("\n"), false);
  });
});

describe("helpers", () => {
  it("climb returns null for an empty start", () => {
    assert.equal(climb(""), null);
  });

  it("formatLine uses none and unset", () => {
    const line = formatLine({ rule: "none", root: null, cwd: "/c", launcherDir: "/l", pluginRoot: undefined });
    assert.equal(line, "sentinel-skeleton power: rule=none root=none cwd=/c launcher=/l plugin_root=unset");
  });

  it("formatLine shows the plugin root", () => {
    const line = formatLine({ rule: "env", root: "/r", cwd: "/c", launcherDir: "/l", pluginRoot: "/p" });
    assert.equal(line, "sentinel-skeleton power: rule=env root=/r cwd=/c launcher=/l plugin_root=/p");
  });

  it("writePointer makes the folders and writes one line", () => {
    const fresh = path.join(base, "fresh-home");
    writePointer(fresh, cloneA);
    assert.equal(fs.readFileSync(pointerPath(fresh), "utf8"), cloneA + "\n");
  });
});
