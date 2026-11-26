// Boundary scan for the shared Book Map package. Reads src (comments included) and
// reports what the rung package scan reports, plus 3D effects, motion, images, outside
// addresses, selectors of the rung package, width reads, and roles or focus stops.
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE = /\.(ts|tsx|css|mjs|js)$/;
const COLOR_HEX = /#[0-9a-fA-F]{3,8}\b/;
const COLOR_FUNC = /\b(rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color)\s*\(/;
const FONT_NAME = /\b(Barlow|Plex|Arial|Helvetica|Roboto|Inter|Menlo|Consolas|Georgia|Times|Courier|Verdana)\b/;
const FONT_FAMILY_DECL = /font-family\s*:\s*([^;}]*)/g;
const TOKEN_FALLBACK = /var\(\s*--rung-[\w-]+\s*,/;
const NETWORK = /\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\b/;
const STORAGE = /\b(localStorage|sessionStorage)\b/;
const IMPORT_PATTERNS = [
  /\bfrom\s*['"]([^'"]+)['"]/g,
  /\bimport\s*['"]([^'"]+)['"]/g,
  /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
];
const FORBIDDEN_WORDS = new Set(["chapter", "article", "drill", "nec", "midnight", "spanish"]);
const EXTRA_RULES = [
  ["3d effect", /\bperspective\b|\b(?:rotate[XYZ]|rotate3d|translateZ|translate3d|scale3d|matrix3d)\s*\(|preserve-3d|\b(?:box|text)-shadow\b|drop-shadow|\bfilter\s*:|backdrop-filter/],
  ["motion", /@keyframes|\banimation\b|\btransition\b|requestAnimationFrame|setInterval|setTimeout/],
  ["image", /<img\b|<image\b|\burl\s*\(|data:|\.(?:png|jpe?g|gif|webp|avif|ico|bmp|svg)\b|@font-face/i],
  ["outside address", /(?:https?:)?\/\/[a-z0-9]/i],
  ["rung selector", /\.tr-[a-z]/],
  ["width read", /\b(?:innerWidth|outerWidth|ResizeObserver|clientWidth|offsetWidth|getBoundingClientRect|matchMedia)\b/],
  ["role or focus", /\brole\s*=|aria-live|aria-atomic|tabIndex|tabindex/],
];

function isTestFile(file) {
  return /\.test\.[^./\\]+$/.test(path.basename(file));
}

export function walk(dir) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return [];
  }
  const files = [];
  for (const name of entries) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) files.push(...walk(full));
    else files.push(full);
  }
  return files;
}

function wordsOf(name) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
}

export function exportedNames(text) {
  const names = [];
  for (const m of text.matchAll(/\bexport\s+(?:declare\s+)?(?:const|let|function|class|type|interface|enum)\s+([A-Za-z_$][\w$]*)/g)) {
    names.push(m[1]);
  }
  for (const m of text.matchAll(/\bexport\s*(?:type\s*)?\{([^}]*)\}/g)) {
    for (const part of m[1].split(",")) {
      const piece = part.trim().split(/\s+as\s+/).pop();
      if (piece) names.push(piece.replace(/^type\s+/, ""));
    }
  }
  return names;
}

export function badName(name) {
  const words = wordsOf(name);
  if (words.some((w) => FORBIDDEN_WORDS.has(w))) return true;
  return words.some((w, i) => w === "dead" && words[i + 1] === "circuit");
}

/** Returns a list of { file, rule, detail } for every offence under dir/src. */
export function scanPackage(packageDir) {
  const srcDir = path.join(packageDir, "src");
  const found = [];
  for (const file of walk(srcDir)) {
    if (!SOURCE.test(file) || isTestFile(file)) continue;
    const rel = path.relative(packageDir, file);
    const text = readFileSync(file, "utf8");
    const add = (rule, detail) => found.push({ file: rel, rule, detail });
    if (COLOR_HEX.test(text)) add("color literal", "hex color");
    if (COLOR_FUNC.test(text)) add("color literal", "color function");
    if (TOKEN_FALLBACK.test(text)) add("token fallback", "var(--rung-*) with a fallback");
    if (FONT_NAME.test(text)) add("font name", "font name literal");
    for (const m of text.matchAll(FONT_FAMILY_DECL)) {
      if (!/^\s*var\(\s*--rung-[\w-]+\s*\)\s*$/.test(m[1])) add("font name", "font-family is not a --rung token");
    }
    if (NETWORK.test(text)) add("network word", "network call");
    if (STORAGE.test(text)) add("storage", "browser storage");
    for (const [rule, re] of EXTRA_RULES) if (re.test(text)) add(rule, re.source.slice(0, 40));
    for (const pattern of IMPORT_PATTERNS) {
      for (const m of text.matchAll(pattern)) {
        const spec = m[1];
        if (spec === "react" || spec.startsWith("react/")) continue;
        if (spec.startsWith(".")) {
          const outside = path.relative(packageDir, path.resolve(path.dirname(file), spec)).startsWith("..");
          if (outside || /midnight-code-hunt|dead-circuit-check|skeleton-core/.test(spec)) add("import", spec);
          continue;
        }
        add("import", spec);
      }
    }
    if (/\.(ts|tsx)$/.test(file)) {
      for (const name of exportedNames(text)) {
        if (badName(name)) add("exported name", name);
      }
    }
  }
  return found;
}

export function readPackageFacts(packageDir) {
  const pkg = JSON.parse(readFileSync(path.join(packageDir, "package.json"), "utf8"));
  return { name: pkg.name, exports: pkg.exports };
}

function main() {
  const packageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const found = scanPackage(packageDir);
  if (found.length === 0) {
    console.log("check-boundary: ok");
    return;
  }
  for (const f of found) console.error(`check-boundary: ${f.file}: ${f.rule}: ${f.detail}`);
  process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
