import { cleanup, render } from "@testing-library/react";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { RungView } from "./RungView";
import { staticFrame } from "./sweep";
import type { RungStep, StepState } from "./types";

const RUNS = { numRuns: 100 };
const word = fc.stringMatching(/^[A-Za-z0-9]{1,10}$/);
const state = fc.constantFrom<StepState>("closed", "open", "fault", "unpowered");

const stepArb = fc.record({
  label: word,
  pick: word,
  stateWord: word,
  state,
});

describe("RungView over any generic steps", () => {
  it("draws one list item per step, in order, with label, pick, and state word in order", () => {
    fc.assert(
      fc.property(
        fc.array(stepArb, { maxLength: 8 }),
        word,
        word,
        word,
        word,
        word,
        (raw, tagOne, tagTwo, lightLabel, unlit, reading) => {
          cleanup();
          const steps: RungStep[] = raw.map((s, i) => ({ key: `k${i}`, position: i + 1, ...s }));
          const states = steps.map((s) => s.state);
          const { container } = render(
            <RungView
              steps={steps}
              railTags={[tagOne, tagTwo]}
              light={{ label: lightLabel, unlitWord: unlit }}
              meter={{ reading, stateWord: reading }}
              meterPending={{ reading }}
              frame={staticFrame({ states, lit: false }, true)}
            />,
          );
          const items = [...container.querySelectorAll("ol > li.tr-step")];
          expect(items).toHaveLength(steps.length);
          items.forEach((li, i) => {
            const spans = [...li.children].filter((c) => c.tagName === "SPAN");
            expect(li.firstElementChild?.textContent).toBe(steps[i]!.label);
            expect(spans[1]!.textContent).toBe(steps[i]!.pick);
            expect(spans[1]!.attributes.length).toBe(0);
            expect(spans[2]!.textContent).toBe(steps[i]!.stateWord);
            expect(li.lastElementChild?.tagName.toLowerCase()).toBe("svg");
            // The position is printed from data-n, never as text.
            expect(li.getAttribute("data-n")).toBe(String(i + 1));
          });
        },
      ),
      RUNS,
    );
  });

  it("adds no live region, heading, control, or tab stop, and shows only supplied words", () => {
    fc.assert(
      fc.property(fc.array(stepArb, { maxLength: 8 }), word, word, word, (raw, tag, lightLabel, unlit) => {
        cleanup();
        const steps: RungStep[] = raw.map((s, i) => ({ key: `k${i}`, position: i + 1, ...s }));
        const states = steps.map((s) => s.state);
        const { container } = render(
          <RungView
            steps={steps}
            railTags={[tag, tag]}
            light={{ label: lightLabel, unlitWord: unlit }}
            meter={{ reading: tag }}
            meterPending={{ reading: tag }}
            frame={staticFrame({ states, lit: false }, false)}
          />,
        );
        const banned = container.querySelectorAll(
          "[role=status],[role=alert],[role=group],[aria-live],[tabindex],h1,h2,h3,h4,h5,h6,button,a,input,select,textarea",
        );
        expect(banned).toHaveLength(0);
        const supplied = new Set<string>([tag, lightLabel, unlit]);
        for (const s of steps) [s.label, s.pick as string, s.stateWord].forEach((w) => supplied.add(w));
        // The view prints no fixed text of its own: every non-empty text node, trimmed, is one
        // supplied word. Checking node by node keeps two touching words apart.
        const nodes = nonEmptyTextNodes(container);
        expect(nodes.length).toBeGreaterThan(0);
        for (const node of nodes) expect(supplied, node).toContain(node);
      }),
      RUNS,
    );
  });

  it("shows only supplied words when two of them touch (the seed -217814281 case)", () => {
    // Fixed example: the earlier joined-text check removed words across the join and failed here.
    const { container } = render(
      <RungView
        steps={[]}
        railTags={["OO", "OO"]}
        light={{ label: "0", unlitWord: "AO" }}
        meter={{ reading: "0" }}
        meterPending={{ reading: "0" }}
        frame={staticFrame({ states: [], lit: false }, false)}
      />,
    );
    const supplied = new Set(["OO", "0", "AO"]);
    for (const node of nonEmptyTextNodes(container)) expect(supplied).toContain(node);
  });
});

/** The text of every text node under root that holds more than whitespace. */
function nonEmptyTextNodes(root: HTMLElement): string[] {
  const out: string[] = [];
  const walk = (node: Node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) {
        const text = (child.nodeValue ?? "").trim();
        if (text !== "") out.push(text);
      } else if (child.nodeType === Node.ELEMENT_NODE) walk(child);
    }
  };
  walk(root);
  return out;
}
