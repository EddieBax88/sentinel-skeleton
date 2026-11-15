import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { APP_ROOT, read, sourceFiles } from "../support/files";

// Requirements 11.14, 16.3, 16.6, 17.10: no external image, font, or script
// reference; no zoom lock; lang="en".

const html = read(join(APP_ROOT, "index.html"));
const src = sourceFiles();
const css = src.filter((f) => f.endsWith(".css"));
const code = src.filter((f) => /\.[cm]?[jt]sx?$/.test(f));

const EXTERNAL = String.raw`(?:https?:)?//`;

describe("index.html", () => {
  it('declares lang="en"', () => {
    expect(html).toMatch(/<html\b[^>]*\blang=["']en["']/i);
  });

  it("viewport meta has no zoom lock", () => {
    const meta = html.match(/<meta\b[^>]*name=["']viewport["'][^>]*>/i)?.[0];
    expect(meta).toBeDefined();
    expect(meta).not.toMatch(/user-scalable\s*=\s*(no|0)/i);
    expect(meta).not.toMatch(/maximum-scale\s*=\s*1(\.0*)?\b/i);
    expect(meta).not.toMatch(/minimum-scale/i);
  });

  it("has no external script, stylesheet, image, font, or preload reference", () => {
    const tags = html.match(/<(script|link|img|source|iframe|video|audio)\b[^>]*>/gi) ?? [];
    const offenders = tags.filter((t) =>
      new RegExp(String.raw`\b(?:src|href|srcset)=["']\s*${EXTERNAL}`, "i").test(t),
    );
    expect(offenders).toEqual([]);
  });

  it("has no inline CSS url() or @import to an external origin", () => {
    expect(html).not.toMatch(new RegExp(String.raw`url\(\s*["']?${EXTERNAL}`, "i"));
    expect(html).not.toMatch(/@import/i);
  });
});

describe("CSS", () => {
  it("has CSS files to check", () => {
    expect(css.length).toBeGreaterThan(0);
  });

  it("has no external url(), @import, or remote @font-face", () => {
    const offenders: string[] = [];
    for (const f of css) {
      const text = read(f);
      if (new RegExp(String.raw`url\(\s*["']?${EXTERNAL}`, "i").test(text)) offenders.push(`${f}: url()`);
      if (new RegExp(String.raw`@import\s+(?:url\(\s*)?["']?${EXTERNAL}`, "i").test(text))
        offenders.push(`${f}: @import`);
    }
    expect(offenders).toEqual([]);
  });
});

describe("source", () => {
  it("has no external src / srcset / image / font / script reference", () => {
    const offenders: string[] = [];
    const attr = new RegExp(String.raw`\b(?:src|srcSet|srcset|poster)\s*=\s*\{?\s*["'\`]\s*${EXTERNAL}`);
    const importExt = new RegExp(String.raw`(?:\bfrom\s*|\bimport\s*\(?\s*)["']https?://`);
    const urlFn = new RegExp(String.raw`url\(\s*["']?${EXTERNAL}`, "i");
    const dom = /\b(?:new\s+(?:Image|FontFace)|importScripts|fetch|XMLHttpRequest|sendBeacon)\b/;
    for (const f of code) {
      const text = read(f);
      if (attr.test(text)) offenders.push(`${f}: src attribute`);
      if (importExt.test(text)) offenders.push(`${f}: remote import`);
      if (urlFn.test(text)) offenders.push(`${f}: url()`);
      if (/<link\b[^>]*\bhref=["'`]\s*(?:https?:)?\/\//i.test(text)) offenders.push(`${f}: <link>`);
      if (dom.test(text)) offenders.push(`${f}: ${text.match(dom)?.[0]}`);
    }
    expect(offenders).toEqual([]);
  });

  it("does not lock zoom anywhere", () => {
    const offenders = code.filter((f) => /user-scalable\s*=\s*(no|0)/i.test(read(f)));
    expect(offenders).toEqual([]);
  });
});
