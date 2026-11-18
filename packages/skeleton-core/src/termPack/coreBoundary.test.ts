// @vitest-environment node
// Feature: term-pack, Core boundary examples
// **Validates: Requirements 1.1, 1.7, 1.8, 4.4, 12.6**
import { describe, it, expect } from 'vitest';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as core from '../index.js';
import type {
  TermStatus,
  TermEntry,
  TermPack,
  AuditRecord,
  WordingResult,
  NoWordingResult,
  LearnerResult,
} from '../index.js';

const here = dirname(fileURLToPath(import.meta.url));
const CORE_SRC = resolve(here, '..');
const PKG_ROOT = resolve(here, '..', '..');

function walk(dir: string, out: string[]): void {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|mts|js|mjs)$/.test(e.name)) out.push(p);
  }
}

function coreSourceFiles(): string[] {
  const all: string[] = [];
  walk(CORE_SRC, all);
  return all.filter((f) => !/\.test\.(ts|tsx)$/.test(f));
}

describe('term-pack Core boundary', () => {
  it('index exports the four term-pack functions', () => {
    expect(typeof core.defineTermPack).toBe('function');
    expect(typeof core.lookupTerm).toBe('function');
    expect(typeof core.validateTermPack).toBe('function');
    expect(typeof core.validateTermPackAudit).toBe('function');
  });

  it('index exports the term-pack types (compile-time)', () => {
    const status: TermStatus = 'found';
    const entry: TermEntry = { english: 'placeholder term alpha', status, checked: false };
    const noWording: NoWordingResult = { found: false };
    const result: LearnerResult = noWording;
    const types: [TermEntry, TermPack | undefined, AuditRecord | undefined, WordingResult | undefined, LearnerResult] = [
      entry,
      undefined,
      undefined,
      undefined,
      result,
    ];
    expect(types[0].checked).toBe(false);
  });

  it('Core exports no function that sets checked', () => {
    const names = Object.keys(core).filter((k) => typeof (core as Record<string, unknown>)[k] === 'function');
    expect(names.filter((n) => /check(ed)?/i.test(n) && /^(set|mark|approve|confirm)/i.test(n))).toEqual([]);
    expect(names.filter((n) => /^(setChecked|markChecked|check)$/i.test(n))).toEqual([]);

    // No Core source assigns checked to true (type-position and read-only uses excluded).
    const offenders: string[] = [];
    for (const f of coreSourceFiles()) {
      const text = readFileSync(f, 'utf8');
      if (/\bchecked\s*[:=]\s*true\b/.test(text) || /\.checked\s*=[^=]/.test(text)) offenders.push(f);
    }
    expect(offenders).toEqual([]);
  });

  it('no Core file imports an audit file', () => {
    const spec = /(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"']+)["']/g;
    const offenders: string[] = [];
    for (const f of coreSourceFiles()) {
      const text = readFileSync(f, 'utf8');
      for (const m of text.matchAll(spec)) {
        if (/\.audit(\.[a-z]+)?$/.test(m[1])) offenders.push(`${f}: ${m[1]}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('the fast-check boundary check on the main entry graph passes', async () => {
    // Async spawn keeps the worker's event loop free while tsc -b runs.
    const run = promisify(execFile);
    const r = await run('npm', ['run', 'check:boundary'], { cwd: PKG_ROOT, encoding: 'utf8' });
    expect(r.stdout).toContain('boundary check passed');
  }, 240_000);
});
