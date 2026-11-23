#!/usr/bin/env python3
"""Checks the edit list of design section 10.2 against the working tree.

Usage: python3 .kiro/specs/instrument-panel/check_edits.py   (run from the repository root)

For each edit item "- E<n>." of design section 10.2 it checks:
  replace edit: the new text is present in the named file, and the old text is gone;
  insert edit:  the new lines are present in the named file;
  append edit:  a line of the named file ends with the added text.
It then runs `git diff --name-status 79308b9..HEAD` and checks that every existing test file that was
modified (a *.test.ts or *.test.tsx file, or any file under a test/ folder) is named in the edit list.
New files are not checked. It prints one line for each failure, then the number of edits checked, then
RESULT: OK or RESULT: FAIL.
"""
import re
import subprocess
import sys

DESIGN = ".kiro/specs/instrument-panel/design.md"
BASE = "79308b9"
EM_DASH = chr(0x2014)


def block_text(lines):
    """Joins the indented lines of an old or new block, dropping the 4-space indent."""
    if not lines:
        return None
    return "\n".join(l[4:] if l.startswith("    ") else l.strip() for l in lines)


def parse_edits(design_path):
    text = open(design_path, encoding="utf-8").read()
    start = text.index("### 10.2")
    end = text.index("### 10.3")
    sec = text[start:end].split("\n")
    edits = {}
    i = 0
    while i < len(sec):
        m = re.match(r"- (E\d+)\. `([^`:]+):[^`]*`(.*)$", sec[i])
        if not m:
            i += 1
            continue
        eid, path, tail = m.group(1), m.group(2), m.group(3)
        kind = "append" if "append to the end of the line" in tail else "insert" if "insert after" in sec[i] else "replace"
        old, new, mode = [], [], None
        j = i + 1
        while j < len(sec):
            line = sec[j]
            if re.match(r"- E\d+\. ", line) or line.startswith("#"):
                break
            if line.startswith("  - old:"):
                mode = "old"
            elif line.startswith("  - new:"):
                mode = "new"
                rest = line[len("  - new:"):].strip()
                if rest:
                    new.append("    " + rest)
            elif line == "":
                mode = None  # a truly empty line ends a block (blank lines inside a block are indented)
            elif mode == "old":
                old.append(line)
            elif mode == "new":
                new.append(line)
            j += 1
        edits[eid] = {"path": path, "kind": kind, "old": block_text(old), "new": block_text(new), "old_raw": old}
        i = j
    return edits


def fix_dash(s):
    return None if s is None else s.replace("<U+2014>", EM_DASH)


def read(path):
    try:
        return open(path, encoding="utf-8").read()
    except OSError:
        return None


def check_edit(eid, e, failures):
    path = e["path"]
    body = read(path)
    if body is None:
        failures.append(f"{eid}: file {path} cannot be read")
        return
    new, old = fix_dash(e["new"]), fix_dash(e["old"])
    if new is None:
        failures.append(f"{eid}: the edit list holds no new text")
        return
    if e["kind"] == "append":
        added = new.split("\n", 1)[1] if "\n" in new else new
        if not any(line.endswith(added) for line in body.split("\n")):
            failures.append(f"{eid}: no line of {path} ends with the added text")
        return
    if e["kind"] == "insert":
        if new not in body:
            failures.append(f"{eid}: the inserted lines are not in {path}")
        return
    if new not in body:
        failures.append(f"{eid}: the new text is not in {path}")
    if old is not None and old not in new and old in body:
        failures.append(f"{eid}: the old text is still in {path}")


def modified_test_files():
    out = subprocess.check_output(["git", "diff", "--name-status", f"{BASE}..HEAD"], text=True)
    files = []
    for line in out.splitlines():
        parts = line.split("\t")
        status, names = parts[0], parts[1:]
        if status.startswith("M"):
            for n in names:
                if re.search(r"\.test\.tsx?$", n) or "/test/" in "/" + n:
                    files.append(n)
    return files


def main():
    edits = parse_edits(DESIGN)
    failures = []
    for eid, e in edits.items():
        check_edit(eid, e, failures)
    named = {e["path"] for e in edits.values()}
    for f in modified_test_files():
        if f not in named:
            failures.append(f"{f}: an existing test file was modified and no edit names it")
    for f in failures:
        print(f"FAIL {f}")
    print(f"{len(edits)} edits checked")
    print("RESULT: OK" if not failures else "RESULT: FAIL")
    return 0 if not failures else 1


if __name__ == "__main__":
    sys.exit(main())
