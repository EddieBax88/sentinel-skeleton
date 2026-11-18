// @vitest-environment node
// Feature: term-pack, task 12.4 test c: the Core holds no shipped literal
// **Validates: Requirements 10.13**
// The shipped files are read as text by path. No app file is imported.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(here, '..', '..', '..', '..');
const CORE_SRC = resolve(here, '..');

const SHIPPED = [
  'midnight-code-hunt/src/data/termPack.es2023.ts',
  'dead-circuit-check/src/data/termPack.es2023.ts',
];

function stringField(text: string, field: string): string | undefined {
  return new RegExp(`\\b${field}\\s*:\\s*(["'\`])([^"'\`]*)\\1`).exec(text)?.[2];
}

function numberField(text: string, field: string): string | undefined {
  return new RegExp(`\\b${field}\\s*:\\s*(\\d+)\\b`).exec(text)?.[1];
}

function walk(dir: string, out: string[]): void {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|mts|js|mjs)$/.test(e.name)) out.push(p);
  }
}

describe('Core holds no shipped term pack literal', () => {
  const shipped = SHIPPED.map((rel) => {
    const text = readFileSync(join(REPO, rel), 'utf8');
    return {
      rel,
      language: stringField(text, 'language'),
      edition: numberField(text, 'sourceEdition'),
      label: stringField(text, 'editionLabel'),
    };
  });

  it('reads a Language_Tag, Source_Edition, and Edition_Label from each shipped file', () => {
    for (const s of shipped) {
      expect(s.language, `${s.rel} language`).toBeTruthy();
      expect(s.edition, `${s.rel} sourceEdition`).toBeTruthy();
      expect(s.label, `${s.rel} editionLabel`).toBeTruthy();
    }
  });

  it('no Core term pack source file holds any of them as a literal', () => {
    const files: string[] = [];
    walk(join(CORE_SRC, 'termPack'), files);
    files.push(join(CORE_SRC, 'index.ts'));
    const sources = files.filter((f) => !/\.test\.(ts|tsx)$/.test(f));
    expect(sources.length).toBeGreaterThan(0);

    const offenders: string[] = [];
    for (const f of sources) {
      const text = readFileSync(f, 'utf8');
      for (const s of shipped) {
        for (const value of [s.language, s.label]) {
          if (value === undefined) continue;
          const quoted = [`"${value}"`, `'${value}'`, `\`${value}\``];
          if (quoted.some((q) => text.includes(q))) offenders.push(`${f}: ${value}`);
        }
        if (s.edition !== undefined && new RegExp(`(?<![\\w.])${s.edition}(?![\\w.])`).test(text)) {
          offenders.push(`${f}: ${s.edition}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
