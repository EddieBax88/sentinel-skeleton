// Copy-rules test: no step counts or time-savings figures, exact Method labels,
// no "Guided"/"Timed" mode names, and Stage names with no number or "n of m" text.
// Validates: Requirements 13.14, 14.6, 20.7, 20.8
// Scope: string literals in every non-test source file under src/ (this covers copy kept
// in local constants), every string in the Data_Sets, and the text the app renders.

import { createElement, type FunctionComponent } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App, type AppProps } from "../../src/App";
import { FIXED } from "../../src/copy/strings";
import { boxFillData } from "../../src/data/boxFill.data";
import { conduitFillData } from "../../src/data/conduitFill.data";
import { motorData } from "../../src/data/motor.data";
import { buildConduitFill } from "../../src/logic/calc/conduitFill";
import type { CalculatorEntry } from "../../src/logic/filterCalculators";
import { STAGE_NAMES } from "../../src/logic/stageEngine";
import { ThemeProvider } from "../../src/ui/ThemeProvider";
import { fictionalConduit } from "../fixtures/fictionalConduit";
import { APP_ROOT, read, sourceFiles } from "../support/files";

vi.mock("../../src/config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

afterEach(cleanup);

type Found = { where: string; text: string };

/** Pull the contents of string and template literals out of TS/TSX source, skipping comments. */
function literals(src: string): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    const n = src[i + 1];
    if (c === "/" && n === "/") {
      while (i < src.length && src[i] !== "\n") i++;
    } else if (c === "/" && n === "*") {
      const end = src.indexOf("*/", i + 2);
      i = end === -1 ? src.length : end + 2;
    } else if (c === '"' || c === "'" || c === "`") {
      let j = i + 1;
      let buf = "";
      while (j < src.length && src[j] !== c) {
        if (src[j] === "\\") {
          buf += src[j + 1] ?? "";
          j += 2;
        } else {
          buf += src[j];
          j++;
        }
      }
      out.push(buf);
      i = j + 1;
    } else i++;
  }
  return out;
}

/** JSX text between tags, for copy written directly in markup. */
function jsxText(src: string): string[] {
  return [...src.matchAll(/>([^<>{}=;]*[A-Za-z]{3,}[^<>{}=;]*)</g)].map((m) => (m[1] ?? "").trim());
}

function dataStrings(node: unknown, out: string[] = []): string[] {
  if (typeof node === "string") out.push(node);
  else if (Array.isArray(node)) node.forEach((v) => dataStrings(v, out));
  else if (node && typeof node === "object") Object.values(node).forEach((v) => dataStrings(v, out));
  return out;
}

const NUMBER_WORD = "(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\\d+)";
const STEP_COUNT = [
  new RegExp(`\\b${NUMBER_WORD}[- ](?:step|stage|stages|steps)\\b`, "i"),
  new RegExp(`\\b(?:step|stage)s?\\s+(?:${NUMBER_WORD}|n)\\b`, "i"),
  // The four size fractions that name boxes, trade sizes, and motors are not step counts.
  /\b(?!(?:1\/2|3\/4|1\/4|1\/8)\b)(?:\d+|n)\s*(?:\/|of)\s*(?:\d+|m)\b/i,
  new RegExp(`\\b${NUMBER_WORD}\\s+(?:more\\s+)?(?:steps|stages)\\b`, "i"),
  /\b(?:first|second|third|fourth|last|final|next)\s+(?:step|stage)\b/i,
];
const TIME_SAVINGS = [
  /\b(?:sav(?:e|es|ed|ing|ings)|cuts?|shaves?|reduces?)\b[^.]*\b\d+(?:\.\d+)?\s*(?:%|percent|seconds?|minutes?|mins?|hours?|x)/i,
  /\b\d+(?:\.\d+)?\s*(?:%|percent|x)\s+(?:faster|quicker|less time)/i,
  /\b\d+(?:\.\d+)?\s*(?:seconds?|minutes?|mins?|hours?)\s+(?:faster|quicker|saved|sooner)/i,
  /\b(?:faster|quicker)\s+by\s+\d/i,
];

const srcCopy: Found[] = sourceFiles()
  .filter((p) => /\.(ts|tsx)$/.test(p))
  .flatMap((p) => {
    const src = read(p);
    const rel = p.slice(APP_ROOT.length + 1);
    return [...literals(src), ...(p.endsWith(".tsx") ? jsxText(src) : [])].map((text) => ({ where: rel, text }));
  })
  .filter((f) => f.text.trim().length > 0);

const dataCopy: Found[] = [
  ["boxFill", boxFillData],
  ["conduitFill", conduitFillData],
  ["motor", motorData],
].flatMap(([name, d]) => dataStrings(d).map((text) => ({ where: `data:${name as string}`, text })));

function renderApp(entries: CalculatorEntry[]) {
  return render(createElement(ThemeProvider, null, createElement(App as FunctionComponent<AppProps>, { entries, buildMode: "test" })));
}

function renderedText(): Found[] {
  const entries: CalculatorEntry[] = [{ plugin: buildConduitFill(fictionalConduit), dataSet: fictionalConduit }];
  renderApp(entries);
  const out: Found[] = [{ where: "rendered:live", text: document.body.textContent ?? "" }];
  fireEvent.click(screen.getByRole("radio", { name: new RegExp(FIXED.modeStepByStep) }));
  out.push({ where: "rendered:step-choose", text: document.body.textContent ?? "" });
  fireEvent.click(screen.getByRole("radio", { name: /Fixture preset/ }));
  out.push({ where: "rendered:step-stage", text: document.body.textContent ?? "" });
  return out;
}

const allCopy = (): Found[] => [...srcCopy, ...dataCopy, ...renderedText()];

function hits(copy: Found[], patterns: RegExp[]): string[] {
  return copy.flatMap(({ where, text }) =>
    patterns.flatMap((re) => {
      const m = re.exec(text);
      return m ? [`${where}: "${m[0]}"`] : [];
    }),
  );
}

describe("copy scan inputs", () => {
  it("finds source, data, and rendered copy to check", () => {
    expect(srcCopy.length).toBeGreaterThan(20);
    expect(dataCopy.length).toBeGreaterThan(0);
    const files = new Set(srcCopy.map((f) => f.where));
    for (const f of ["StepStage.tsx", "StepEndScreen.tsx", "StepByStep.tsx", "ModeControl.tsx", "stageEngine.ts"]) {
      expect([...files].some((w) => w.endsWith(f))).toBe(true);
    }
  });
});

describe("no step count and no time-savings figure (20.7)", () => {
  it("holds no step count in source, data, or rendered copy", () => {
    expect(hits(allCopy(), STEP_COUNT)).toEqual([]);
  });

  it("holds no numeric time-savings figure in source, data, or rendered copy", () => {
    expect(hits(allCopy(), TIME_SAVINGS)).toEqual([]);
  });

  it("lets the size fractions through but not other fractions", () => {
    const text = (t: string) => hits([{ where: "x", text: t }], STEP_COUNT).length;
    for (const ok of ["1/2", "3/4", "2-1/8 in.", "7-1/2 HP", "1-1/4 in."]) expect(text(ok), ok).toBe(0);
    for (const bad of ["2/4", "3 of 4", "1/3"]) expect(text(bad), bad).toBeGreaterThan(0);
  });

  it("detects counts and savings figures it should reject", () => {
    for (const bad of ["a 5-step method", "three steps", "Step 2", "Stage 3 of 4", "2/4", "Save 40% time", "10 minutes faster"]) {
      expect(hits([{ where: "x", text: bad }], [...STEP_COUNT, ...TIME_SAVINGS]).length, bad).toBeGreaterThan(0);
    }
  });
});

describe("Method labels (20.8)", () => {
  const LABELS: string[] = [FIXED.methodIndex, FIXED.methodToc];
  const METHOD_NAME = /\b(?:index keyword|table of contents|toc|index|contents|keyword)\s+(?:lookup|method|search|route|way)\b/gi;

  it("uses the two exact labels", () => {
    expect(LABELS).toEqual(["Index Keyword Lookup", "Table of Contents Lookup"]);
  });

  it("names a Method only with one of the two exact labels", () => {
    const bad = allCopy().flatMap(({ where, text }) =>
      [...text.matchAll(METHOD_NAME)]
        .filter((m) => !LABELS.includes(m[0]))
        .map((m) => `${where}: "${m[0]}"`),
    );
    expect(bad).toEqual([]);
  });

  it("shows the exact label for the Method the fixture offers", () => {
    // The fictional fixture has a Table of Contents trail only, so only that label renders.
    const text = renderedText().map((f) => f.text).join(" ");
    expect(text).toContain(FIXED.methodToc);
  });
});

describe("mode names (14.6)", () => {
  it("names the modes Live calculator and Work it step by step", () => {
    expect(FIXED.modeLive).toBe("Live calculator");
    expect(FIXED.modeStepByStep).toBe("Work it step by step");
  });

  // Requirement change of Dec 2026: the founder-approved micro-subtitle under "Work it step by step"
  // is "Guided math practice". That one phrase is the only copy that may hold the word Guided, and it
  // appears as the tooltip and the subtitle of the mode choice. Timed stays out of every line.
  const APPROVED_PHRASES = [FIXED.modeStepTip];
  it("uses no word Guided or Timed in any copy, except the approved subtitle of the step mode", () => {
    const stripped = allCopy().map((c) => ({
      ...c,
      text: APPROVED_PHRASES.reduce((t, phrase) => t.split(phrase).join(""), c.text),
    }));
    expect(hits(stripped, [/\bguided\b/i, /\btimed\b/i])).toEqual([]);
  });

  it("exposes only the two mode names as mode choices", () => {
    renderApp([{ plugin: buildConduitFill(fictionalConduit), dataSet: fictionalConduit }]);
    const modeRadios = screen
      .getAllByRole("radio")
      .map((r) => r.textContent ?? "")
      .filter((t) => /live calculator|step by step/i.test(t));
    expect(modeRadios.length).toBe(2);
    expect(modeRadios[0]).toContain("Live calculator");
    expect(modeRadios[1]).toContain("Work it step by step");
  });
});

describe("Stage names (13.14)", () => {
  const names = [
    ...Object.values(STAGE_NAMES),
    FIXED.stageFindRule,
    FIXED.stageLookUpValue,
    FIXED.stageDoMath,
    FIXED.stagePickSize,
  ];

  it("carries no digit, number word, or n-of-m text in a Stage name", () => {
    const bad = hits(
      names.map((text) => ({ where: "stage", text })),
      [/\d/, new RegExp(`\\b${NUMBER_WORD}\\b`, "i"), /\bof\b/i, /\b(?:first|second|third|fourth)\b/i],
    );
    expect(bad).toEqual([]);
  });

  it("keeps the strings.ts and stageEngine.ts Stage names identical", () => {
    expect(Object.values(STAGE_NAMES)).toEqual([
      FIXED.stageFindRule,
      FIXED.stageLookUpValue,
      FIXED.stageDoMath,
      FIXED.stagePickSize,
    ]);
  });

  it("shows no Stage number or progress count in the rendered step screen", () => {
    const rendered = renderedText().filter((f) => f.where.startsWith("rendered:step"));
    expect(hits(rendered, STEP_COUNT)).toEqual([]);
    const stageText = rendered[rendered.length - 1]?.text ?? "";
    for (const n of Object.values(STAGE_NAMES)) expect(stageText).toContain(n);
  });
});
