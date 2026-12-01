// Boundary scan for the shared Ghost Voltage package. Reads src (comments included) and reports
// color and font literals, token fallbacks, tokens that are not --ghost-*, network and storage
// words, code-book and app words in exported names, images, outside addresses, selectors of the
// rung package, live regions, imports that leave the package, and any motion other than the bob.
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE = /\.(ts|tsx|css|mjs|js)$/;
const COLOR_HEX = /#[0-9a-fA-F]{3,8}\b/;
const COLOR_FUNC = /\b(rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color)\s*\(/;
const NAMED_COLOR = /:\s*(?:white|black|red|blue|green|yellow|gray|grey)\b/;
const FONT_NAME = /\b(Barlow|Plex|Arial|Helvetica|Roboto|Inter|Menlo|Consolas|Georgia|Times|Courier|Verdana|Shoulders)\b/;
const FONT_FAMILY_DECL = /font-family\s*:\s*([^;}]*)/g;
const TOKEN_FALLBACK = /var\(\s*--[\w-]+\s*,/;
const OTHER_TOKEN = /var\(\s*--(?!ghost-)[\w-]+/;
const NETWORK = /\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|EventSource)\b/;
const STORAGE = /\b(localStorage|sessionStorage|indexedDB|document\.cookie)\b/;
const IMPORT_PATTERNS = [
  /\bfrom\s*['"]([^'"]+)['"]/g,
  /\bimport\s*['"]([^'"]+)['"]/g,
  /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
];
const FORBIDDEN_WORDS = new Set(["chapter", "article", "drill", "nec", "midnight", "spanish", "calculator", "conduit"]);
const EXTRA_RULES = [
  ["motion", /\btransition\b|requestAnimationFrame|setInterval|setTimeout|\binfinite\b/],
  ["image", /<img\b|<image\b|\burl\s*\(|data:|\.(?:png|jpe?g|gif|webp|avif|ico|bmp|svg)\b|@font-face/i],
  ["outside address", /(?:https?:)?\/\/[a-z0-9]/i],
  ["rung selector", /\.tr-[a-z]/],
  ["live region", /aria-live|aria-atomic|role\s*=\s*["'](?:status|alert|log)/],
];

// The only lines that may hold a keyframes rule or an animation: the one bob, and its reduced-motion stop.
const BOB_LINES = [
  /^\s*animation:\s*gv-bob 0\.9s ease-out 1;\s*$/,
  /^\s*animation:\s*none;\s*$/,
  /^@keyframes gv-bob \{\s*$/,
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
  return words.some(
    (w, i) => (w === "dead" && words[i + 1] === "circuit") || (w === "code" && words[i + 1] === "hunt"),
  );
}

/** Returns the trimmed lines that hold a keyframes rule or an animation and are not the bob. */
function motionOutsideBob(text) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => /@keyframes|\banimation\b/.test(line))
    .filter((line) => !BOB_LINES.some((re) => re.test(line)));
}

/** Returns a list of { file, rule, detail } for every offence under dir/src. */
export function scanPackage(packageDir) {
  const srcDir = path.join(packageDir, "src");
  const found = [];
  for (const file of walk(srcDir)) {
    if (!SOURCE.test(file) || isTestFile(file)) continue;
    const rel = path.relative(packageDir, file);
    const text = readFileSync(file, "utf8");
    const isCss = /\.css$/.test(file);
    const add = (rule, detail) => found.push({ file: rel, rule, detail });
    if (COLOR_HEX.test(text)) add("color literal", "hex color");
    if (COLOR_FUNC.test(text)) add("color literal", "color function");
    if (NAMED_COLOR.test(text)) add("color literal", "named color");
    if (TOKEN_FALLBACK.test(text)) add("token fallback", "var(--*) with a fallback");
    if (isCss && OTHER_TOKEN.test(text)) add("foreign token", "var(--*) that is not a --ghost token");
    if (FONT_NAME.test(text)) add("font name", "font name literal");
    for (const m of text.matchAll(FONT_FAMILY_DECL)) {
      if (!/^\s*var\(\s*--ghost-[\w-]+\s*\)\s*$/.test(m[1])) add("font name", "font-family is not a --ghost token");
    }
    if (NETWORK.test(text)) add("network word", "network call");
    if (STORAGE.test(text)) add("storage", "browser storage");
    for (const [rule, re] of EXTRA_RULES) if (re.test(text)) add(rule, re.source.slice(0, 40));
    for (const line of motionOutsideBob(text)) add("motion", line);
    for (const pattern of IMPORT_PATTERNS) {
      for (const m of text.matchAll(pattern)) {
        const spec = m[1];
        if (spec === "react" || spec.startsWith("react/")) continue;
        if (spec.startsWith(".")) {
          const outside = path.relative(packageDir, path.resolve(path.dirname(file), spec)).startsWith("..");
          if (outside) add("import", spec);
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
