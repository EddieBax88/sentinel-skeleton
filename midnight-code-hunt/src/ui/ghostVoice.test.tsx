// Uses fictional fixtures only. Not real NEC content.
// Ghost Voltage and the Voice switch, with a fake speech object in place of the browser's.
import { screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { articleWithPartsDrill } from "../../test/fixtures/fixtureDrills";
import { tryDrill } from "../../test/fixtures/tryDrill";
import {
  guidedDrill,
  openGuidedToc,
  openTimed,
  pick,
  renderApp,
  walkGuidedToc,
} from "../../test/support/appHarness";
import { ANNOUNCE, FIXED, PROSE } from "../copy/strings";
import { speakable } from "../logic/speakable";
import { treeFor } from "../logic/stepEngine";
import { resetWrongPickLines } from "../logic/wrongPickLine";
import { VOICE_RATE, VoiceProvider, type SpeechLike } from "./VoiceProvider";

interface FakeSpeech {
  speech: SpeechLike;
  log: string[];
  voicesUsed: Array<{ name: string; lang: string } | null>;
  langsUsed: string[];
  ratesUsed: number[];
}

function voice(name: string, lang: string, localService: boolean): SpeechSynthesisVoice {
  return { name, lang, localService, default: false, voiceURI: name } as SpeechSynthesisVoice;
}

const VOICES = [
  voice("remote-english", "en-GB", false),
  voice("device-spanish", "es-ES", true),
  voice("device-english", "EN-us", true),
];

function fakeSpeech(voices: SpeechSynthesisVoice[] = VOICES): FakeSpeech {
  const fake: FakeSpeech = { log: [], voicesUsed: [], langsUsed: [], ratesUsed: [], speech: undefined as unknown as SpeechLike };
  fake.speech = {
    speak(u) {
      fake.log.push(`speak:${u.text}`);
      fake.voicesUsed.push(u.voice === null ? null : { name: u.voice.name, lang: u.voice.lang });
      fake.langsUsed.push(u.lang);
      fake.ratesUsed.push(u.rate);
    },
    cancel() {
      fake.log.push("cancel");
    },
    getVoices: () => voices,
  };
  return fake;
}

const wrapWith = (speech: SpeechLike | null) => (children: ReactNode) => (
  <VoiceProvider speech={speech}>{children}</VoiceProvider>
);

const voiceSwitch = () => screen.getByRole("switch", { name: new RegExp(FIXED.voiceLabel) });
const soundSwitch = () => screen.getByRole("switch", { name: new RegExp(FIXED.soundLabel) });
const ghost = () => document.querySelector<SVGElement>(".mch-ghost")!;

beforeEach(() => {
  resetWrongPickLines();
  vi.stubGlobal(
    "SpeechSynthesisUtterance",
    class {
      text: string;
      voice: SpeechSynthesisVoice | null = null;
      lang = "";
      rate = 1;
      constructor(text: string) {
        this.text = text;
      }
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the Voice switch", () => {
  it("is not drawn when the browser cannot speak", () => {
    renderApp({ wrap: wrapWith(null) });
    expect(screen.queryByRole("switch", { name: new RegExp(FIXED.voiceLabel) })).toBeNull();
    expect(screen.getByRole("switch", { name: new RegExp(FIXED.soundLabel) })).toBeInTheDocument();
  });

  it("comes after Sound, starts Off, is the last item of the header, and has a 44 pixel target", () => {
    renderApp({ wrap: wrapWith(fakeSpeech().speech) });
    const sw = voiceSwitch();
    expect(sw).not.toBeChecked();
    const label = sw.closest("label")!;
    const header = document.querySelector("header")!;
    expect(header.lastElementChild).toBe(label);
    expect(label.previousElementSibling).toBe(soundSwitch().closest("label"));
    expect(label.className.split(/\s+/)).toEqual(expect.arrayContaining(["min-h-[44px]", "min-w-[44px]", "mch-voice"]));
    expect(label.textContent).toContain(FIXED.soundOff);
  });
});

describe("Voice Off", () => {
  it("speaks nothing during a Guided run", async () => {
    const fake = fakeSpeech();
    const { user } = renderApp({ drills: [tryDrill], wrap: wrapWith(fake.speech) });
    await user.click(screen.getByRole("button", { name: FIXED.tryGuidedButton }));
    const tree = treeFor(tryDrill, "index");
    await pick(user, "Keyword", tree.find((o) => o.role === "wrong")!.value);
    await pick(user, "Keyword", tree.find((o) => o.role === "correct")!.value);
    expect(fake.log).toEqual([]);
  });
});

describe("Voice On, Guided", () => {
  it("speaks the ready line, then the question, the right and wrong picks, and goes quiet when switched Off", async () => {
    const fake = fakeSpeech();
    const { user } = renderApp({ drills: [tryDrill], wrap: wrapWith(fake.speech) });
    await user.click(voiceSwitch());
    expect(fake.log).toEqual(["cancel", `speak:${FIXED.voiceReady}`]);

    fake.log.length = 0;
    await user.click(screen.getByRole("button", { name: FIXED.tryGuidedButton }));
    expect(fake.log).toEqual(["cancel", `speak:${speakable(tryDrill.question)}`, `speak:${FIXED.stepKeyword}`]);

    const tree = treeFor(tryDrill, "index");
    fake.log.length = 0;
    await pick(user, "Keyword", tree.find((o) => o.role === "wrong")!.value);
    expect(fake.log).toEqual(["cancel", `speak:${PROSE.spokenWrong}`, `speak:${PROSE.wrongPickLine1}`]);
    expect(fake.log.some((entry) => entry.includes(ANNOUNCE.guided("incorrect")))).toBe(false);

    fake.log.length = 0;
    await pick(user, "Keyword", tree.find((o) => o.role === "correct")!.value);
    expect(fake.log.length).toBeLessThanOrEqual(4);
    expect(fake.log[0]).toBe("cancel");
    expect(fake.log[1]).toBe(`speak:${PROSE.spokenRight}`);
    expect(fake.log.at(-1)).toBe(`speak:${FIXED.indexEntryGroup}`);
    expect(fake.log.some((entry) => entry.includes(PROSE.guidedCorrectLine))).toBe(false);

    fake.log.length = 0;
    await user.click(voiceSwitch());
    expect(fake.log).toEqual(["cancel"]);
  });

  it("uses the English voice that lives on the device", async () => {
    const fake = fakeSpeech();
    const { user } = renderApp({ drills: [tryDrill], wrap: wrapWith(fake.speech) });
    await user.click(voiceSwitch());
    await user.click(screen.getByRole("button", { name: FIXED.tryGuidedButton }));
    expect(fake.voicesUsed.length).toBeGreaterThan(0);
    for (const used of fake.voicesUsed) expect(used).toEqual({ name: "device-english", lang: "EN-us" });
    for (const lang of fake.langsUsed) expect(lang).toBe("EN-us");
  });

  it("uses a default language and no voice when the browser lists none", async () => {
    const fake = fakeSpeech([]);
    const { user } = renderApp({ wrap: wrapWith(fake.speech) });
    await user.click(voiceSwitch());
    expect(fake.voicesUsed).toEqual([null]);
    expect(fake.langsUsed).toEqual(["en-US"]);
  });

  it("walks a whole path and ends on the path-complete line", async () => {
    const fake = fakeSpeech();
    const { user } = renderApp({ drills: [guidedDrill], wrap: wrapWith(fake.speech) });
    await user.click(voiceSwitch());
    await openGuidedToc(user);
    await walkGuidedToc(user);
    const afterCancel = fake.log.slice(fake.log.lastIndexOf("cancel") + 1);
    expect(afterCancel[0]).toBe(`speak:${PROSE.spokenRight}`);
    expect(fake.log.at(-1)).toBe(`speak:${PROSE.guidedPathComplete}`);
  });
});

describe("Voice On, Timed", () => {
  it("speaks the question and the first group, then each group as it opens", async () => {
    const fake = fakeSpeech();
    const { user } = renderApp({ wrap: wrapWith(fake.speech) });
    await user.click(voiceSwitch());
    fake.log.length = 0;
    await openTimed(user);
    expect(fake.log).toEqual([
      "cancel",
      `speak:${speakable(articleWithPartsDrill.question)}`,
      `speak:${FIXED.stepKeyword}`,
    ]);

    fake.log.length = 0;
    await pick(user, "Keyword", "Fictional gizmo wiring");
    expect(fake.log).toEqual(["cancel", `speak:${FIXED.stepChapter}`]);

    fake.log.length = 0;
    await pick(user, "Chapter", "Ch 4 Use: equipment");
    expect(fake.log).toEqual(["cancel", `speak:${FIXED.stepArticle}`]);

    // A dead end leaves no pick, so the path-end line is said once.
    fake.log.length = 0;
    await pick(user, "Article", "Article 482");
    expect(fake.log).toEqual(["cancel", `speak:${PROSE.timedPathEnd}`]);
  });
});

describe("the Voice rate", () => {
  it("stays between 1.05 and 1.1, and every spoken line uses it", async () => {
    expect(VOICE_RATE).toBeGreaterThanOrEqual(1.05);
    expect(VOICE_RATE).toBeLessThanOrEqual(1.1);
    const fake = fakeSpeech();
    const { user } = renderApp({ drills: [tryDrill], wrap: wrapWith(fake.speech) });
    await user.click(voiceSwitch());
    await user.click(screen.getByRole("button", { name: FIXED.tryGuidedButton }));
    expect(fake.ratesUsed.length).toBeGreaterThan(0);
    for (const rate of fake.ratesUsed) expect(rate).toBe(VOICE_RATE);
  });
});

describe("Ghost Voltage", () => {
  it("shows its name and its line on the first screen, hidden from assistive technology", () => {
    renderApp({ wrap: wrapWith(null) });
    expect(screen.getByText(FIXED.ghostName).getAttribute("aria-hidden")).toBe("true");
    expect(screen.getByText(PROSE.heroBubble)).toBeInTheDocument();
    expect(ghost().getAttribute("aria-hidden")).toBe("true");
  });

  it("looks sassy after a wrong pick and happy after a right one", async () => {
    const { user } = renderApp({ drills: [tryDrill], wrap: wrapWith(null) });
    await user.click(screen.getByRole("button", { name: FIXED.tryGuidedButton }));
    const tree = treeFor(tryDrill, "index");
    await pick(user, "Keyword", tree.find((o) => o.role === "wrong")!.value);
    expect(ghost().getAttribute("data-mood")).toBe("sass");
    expect(document.querySelector(".mch-say")!.getAttribute("data-mood")).toBe("sass");
    await pick(user, "Keyword", tree.find((o) => o.role === "correct")!.value);
    expect(ghost().getAttribute("data-mood")).toBe("happy");
  });
});
