// Built-output font check. Reads every text file under dist/ and fails when a font
// address that starts with http is found, or when dist/ holds no .woff2 file.
// A font address is an http or https address inside a CSS url(...), or any http or
// https address that ends in .woff2, .woff, .ttf, or .otf. Other addresses that a
// script bundle holds (for example an XML namespace string) are not font addresses.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { walk } from './check-static.mjs';

const BINARY = /\.(woff2?|ttf|otf|eot|png|jpe?g|gif|webp|ico|avif)$/i;
const CSS_URL = /url\(\s*['"]?\s*(?:https?:)?\/\/\s*/i;
const FONT_FILE_ADDRESS = /https?:\/\/[^\s'"()<>]*\.(?:woff2?|ttf|otf)\b/i;

/** Scans <rootDir>/dist. Returns { file, problem } for each offence. */
export function checkFonts(rootDir) {
  const files = walk(path.join(rootDir, 'dist'));
  const problems = [];
  for (const file of files) {
    if (BINARY.test(file)) continue;
    const text = readFileSync(file, 'utf8');
    if (CSS_URL.test(text)) problems.push({ file, problem: 'font address found in a url(...)' });
    else if (FONT_FILE_ADDRESS.test(text)) problems.push({ file, problem: 'font file address found' });
  }
  if (!files.some((f) => /\.woff2$/i.test(f))) {
    problems.push({ file: path.join(rootDir, 'dist'), problem: 'no .woff2 file under dist' });
  }
  return problems;
}

/** Runs the check, prints offenders, returns the exit code. */
export function run(rootDir, log = console.error) {
  const problems = checkFonts(rootDir);
  for (const p of problems) log(`${p.file}: ${p.problem}`);
  return problems.length > 0 ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  process.exit(run(rootDir));
}
