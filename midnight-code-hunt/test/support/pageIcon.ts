// Checks of the page icon (design section 8) for the tests MU-D10, MU-G4, and MU-G10.
// Pure functions over text and paths; each problem list holds one "<what>: <problem>" line per fault.
import { existsSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/** One element of the icon file: its tag name and its attributes. */
export interface IconElement {
  readonly tag: string;
  readonly attrs: Readonly<Record<string, string>>;
}

/** The elements of an SVG text, in order (the root svg element included). */
export function iconElements(svg: string): IconElement[] {
  const out: IconElement[] = [];
  for (const m of svg.matchAll(/<([a-zA-Z][\w:-]*)([^>]*?)\/?>/g)) {
    const attrs: Record<string, string> = {};
    for (const a of m[2]!.matchAll(/([\w:-]+)="([^"]*)"/g)) attrs[a[1]!] = a[2]!;
    out.push({ tag: m[1]!, attrs });
  }
  return out;
}

const GEOMETRY = ["width", "height", "x", "y", "viewBox", "d"];

/** Every number in a geometry attribute that is not a whole number. */
export function nonWholeNumbers(elements: readonly IconElement[]): string[] {
  const out: string[] = [];
  for (const el of elements) {
    for (const name of GEOMETRY) {
      const v = el.attrs[name];
      if (v === undefined) continue;
      for (const n of v.match(/-?[\d.]+(?:e-?\d+)?/gi) ?? []) {
        if (!/^\d+$/.test(n)) out.push(`${el.tag} ${name}: ${n}`);
      }
    }
  }
  return out;
}

/**
 * The corner points of a path drawn with absolute M, L, H, V, and Z only.
 * Throws on any other command, so a curve or a relative step is named.
 */
export function pathPoints(d: string): [number, number][] {
  const pts: [number, number][] = [];
  let x = 0;
  let y = 0;
  const parts = d.match(/[A-Za-z]|-?[\d.]+/g) ?? [];
  let cmd = "";
  for (let i = 0; i < parts.length; ) {
    const p = parts[i]!;
    if (/[A-Za-z]/.test(p)) {
      cmd = p;
      i += 1;
      if (cmd === "Z") continue;
      if (!["M", "L", "H", "V"].includes(cmd)) throw new Error(`path command ${cmd} is not allowed`);
      continue;
    }
    if (cmd === "M" || cmd === "L") {
      x = Number(parts[i]);
      y = Number(parts[i + 1]);
      i += 2;
    } else if (cmd === "H") {
      x = Number(p);
      i += 1;
    } else if (cmd === "V") {
      y = Number(p);
      i += 1;
    } else throw new Error(`number ${p} after ${cmd || "no command"}`);
    pts.push([x, y]);
  }
  return pts;
}

/** The cells of a size by size grid whose centers lie inside the polygon (even-odd rule). */
export function filledCells(points: readonly [number, number][], size: number): boolean[][] {
  const grid: boolean[][] = [];
  for (let row = 0; row < size; row += 1) {
    const line: boolean[] = [];
    for (let col = 0; col < size; col += 1) {
      const cx = col + 0.5;
      const cy = row + 0.5;
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
        const [xi, yi] = points[i]!;
        const [xj, yj] = points[j]!;
        if (yi > cy !== yj > cy && cx < ((xj - xi) * (cy - yi)) / (yj - yi) + xi) inside = !inside;
      }
      line.push(inside);
    }
    grid.push(line);
  }
  return grid;
}

/** Every run of filled cells, across or down, that is narrower than `least` cells. */
export function thinRuns(grid: readonly (readonly boolean[])[], least: number): string[] {
  const out: string[] = [];
  const size = grid.length;
  const scan = (get: (a: number, b: number) => boolean, label: string) => {
    for (let a = 0; a < size; a += 1) {
      let run = 0;
      for (let b = 0; b <= size; b += 1) {
        if (b < size && get(a, b)) run += 1;
        else {
          if (run > 0 && run < least) out.push(`${label} ${a}: a run of ${run} ending before ${b}`);
          run = 0;
        }
      }
    }
  };
  scan((r, c) => grid[r]![c]!, "row");
  scan((c, r) => grid[r]![c]!, "column");
  return out;
}

/** The value of a custom property inside `css`, or undefined. */
export function tokenValue(css: string, name: string): string | undefined {
  const m = new RegExp(`${name.replace(/-/g, "\\-")}\\s*:\\s*([^;]+);`).exec(css);
  return m ? m[1]!.trim() : undefined;
}

/** The first @theme block of a stylesheet (Dead Circuit Check keeps its dark values there). */
export function themeBlock(css: string): string {
  const at = css.indexOf("@theme {");
  if (at < 0) return "";
  return css.slice(at, css.indexOf("\n}", at));
}

const IMAGE = /\.(?:svg|png|jpe?g|gif|webp|avif|ico|bmp)$/i;
const SKIP = new Set(["node_modules", "dist", ".git"]);

/** The image files under `root`, as sorted paths from `root`, outside node_modules, dist, and .git. */
export function imageFiles(root: string): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) {
        if (!SKIP.has(name)) walk(p);
      } else if (IMAGE.test(name)) out.push(relative(root, p).split("\\").join("/"));
    }
  };
  walk(root);
  return out.sort();
}

/** The two image files the repository may hold: the page icons. */
export const ICON_FILES: readonly string[] = ["dead-circuit-check/public/icon.svg", "midnight-code-hunt/public/icon.svg"];

/** The example pack's own page icon. Allowed when it exists, never required (conflicts row 24). */
export const OPTIONAL_ICON_FILES: readonly string[] = ["creaky-ladder-check/public/icon.svg"];

/** Each image path that is not a page icon, and each page icon that is missing. */
export function imageProblems(paths: readonly string[]): string[] {
  const out = paths.filter((p) => !ICON_FILES.includes(p) && !OPTIONAL_ICON_FILES.includes(p)).map((p) => `${p}: an image file that is not a page icon`);
  for (const p of ICON_FILES) if (!paths.includes(p)) out.push(`${p}: the page icon is missing`);
  return out;
}

/**
 * G-M: the page has one link with rel="icon" and type="image/svg+xml", its href is a path with one
 * leading slash, and it names a file in `publicDir`.
 */
export function iconLinkProblems(html: string, publicDir: string): string[] {
  const links = [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]);
  const attr = (tag: string, name: string) => new RegExp(`\\b${name}="([^"]*)"`, "i").exec(tag)?.[1];
  const icons = links.filter((l) => (attr(l, "rel") ?? "").split(/\s+/).includes("icon"));
  if (icons.length !== 1) return [`index.html: ${icons.length} icon links, not one`];
  const link = icons[0]!;
  const out: string[] = [];
  if (attr(link, "type") !== "image/svg+xml") out.push(`index.html: icon link type is ${attr(link, "type") ?? "missing"}`);
  const href = attr(link, "href") ?? "";
  if (!/^\/[^/]/.test(href)) out.push(`index.html: icon href ${href} is not a path with one leading slash`);
  else {
    const file = join(publicDir, ...href.slice(1).split("/"));
    if (!existsSync(file) || !statSync(file).isFile()) out.push(`index.html: icon href ${href} names no file of public`);
  }
  return out;
}
