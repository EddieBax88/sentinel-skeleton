// The width the meter offers its reading in the row layout, read from rung.css, and the widest reading
// that fits on one line. Arithmetic: the number font (IBM Plex Mono) advances 0.6 em for every glyph a
// reading uses. Used by DU-G8 and DL-P6.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { APP_ROOT } from "./files";

export const RUNG_CSS = readFileSync(resolve(APP_ROOT, "..", "packages", "trail-rung", "src", "rung.css"), "utf8");
const REM = 16;
const ADVANCE_EM = 0.6;

const px = (v: string, font = REM): number =>
  v.endsWith("rem") ? Number(v.slice(0, -3)) * REM : v.endsWith("em") ? Number(v.slice(0, -2)) * font : v.endsWith("px") ? Number(v.slice(0, -2)) : Number(v);

function body(css: string, selector: string, inMedia: boolean): string {
  const media = css.search(/@media/);
  const part = inMedia ? css.slice(media) : css.slice(0, media);
  for (const m of part.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (m[1]!.trim().endsWith(selector)) return m[2]!;
  throw new Error(`no rule ${selector}`);
}

export interface MeterNumbers {
  readonly textRoom: number;
  readonly fontPx: number;
  readonly spacingPx: number;
}

/** The text room of the meter in the row layout, and the size and spacing of its first line. */
export function meterNumbers(css: string = RUNG_CSS): MeterNumbers {
  const end = body(css, ".tr-end", true);
  const basis = px(/flex:\s*0 0 ([\d.]+rem)/.exec(end)![1]!);
  const endX = /padding:\s*([\d.]+rem)\s+([\d.]+rem)/.exec(end)![2]!;
  const meter = body(css, ".tr-meter", false);
  const meterX = /padding:\s*([\d.]+rem)\s+([\d.]+rem)/.exec(meter)![2]!;
  const border = px(/border:\s*(\d+px)/.exec(meter)![1]!);
  const first = body(css, ".tr-meter::first-line", false);
  const fontPx = px(/font-size:\s*([\d.]+(?:rem|px))/.exec(first)![1]!);
  const ownSpacing = /letter-spacing:\s*([\d.]+(?:em|rem|px)?)/.exec(first)?.[1];
  // Without its own value, the first line inherits the meter's spacing, computed on the meter's 1rem font.
  const spacingPx = ownSpacing !== undefined ? px(ownSpacing, fontPx) : px(/letter-spacing:\s*([\d.]+em)/.exec(meter)![1]!, REM);
  return { textRoom: basis - 2 * px(endX) - 2 * px(meterX) - 2 * border, fontPx, spacingPx };
}

/** The most characters a reading can have and stay on one line. */
export function widestFit(n: MeterNumbers = meterNumbers()): number {
  return Math.floor(n.textRoom / (ADVANCE_EM * n.fontPx + n.spacingPx) + 1e-9);
}

/** Readings that do not fit on one line, and a first line under 1rem. */
export function meterProblems(readings: readonly string[], n: MeterNumbers = meterNumbers()): string[] {
  const out: string[] = [];
  if (n.fontPx < REM) out.push(`first-line size ${n.fontPx}px is under 1rem`);
  const max = widestFit(n);
  for (const r of readings) if (r.length > max) out.push(`"${r}" needs ${r.length} characters; ${max} fit`);
  return out;
}
