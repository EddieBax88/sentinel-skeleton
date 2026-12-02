// Fictional strings and names only.
import { render, screen } from "@testing-library/react";
import { act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AudioProvider, useAudio, VOICE_RATE, type AudioValue, type SpeechLike } from "./AudioProvider";
import { AudioSwitch } from "./AudioSwitch";
import type { SoundCue, SoundEngine } from "./soundCues";

class FakeUtterance {
  text: string;
  voice: unknown = null;
  lang = "";
  rate = 1;
  constructor(text: string) {
    this.text = text;
  }
}

beforeEach(() => {
  vi.stubGlobal("SpeechSynthesisUtterance", FakeUtterance);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function fakeEngine(log: string[]): SoundEngine {
  return {
    unlock: () => {
      log.push("unlock");
    },
    play: (cue: SoundCue) => {
      log.push(cue);
    },
  };
}

function fakeSpeech(log: string[], rates: number[] = []): SpeechLike {
  return {
    speak: (u) => {
      const utterance = u as unknown as FakeUtterance;
      log.push(`speak:${utterance.text}`);
      rates.push(utterance.rate);
    },
    cancel: () => {
      log.push("cancel");
    },
    getVoices: () => [],
  };
}

function Probe({ into }: { into: { current: AudioValue | null } }) {
  into.current = useAudio();
  return null;
}

describe("GV-3: one Audio state for the cues and the voice", () => {
  it("is Off and silent with no provider", () => {
    const into: { current: AudioValue | null } = { current: null };
    render(<Probe into={into} />);
    expect(into.current?.on).toBe(false);
    expect(into.current?.canSpeak).toBe(false);
    expect(() => {
      into.current?.play("relay");
      into.current?.say("Hello.");
      into.current?.setOn(true);
    }).not.toThrow();
  });

  it("starts On, plays cues, and speaks each line at the set rate", () => {
    const log: string[] = [];
    const rates: number[] = [];
    const into: { current: AudioValue | null } = { current: null };
    render(
      <AudioProvider engine={fakeEngine(log)} speech={fakeSpeech(log, rates)}>
        <Probe into={into} />
      </AudioProvider>,
    );
    expect(into.current?.on).toBe(true);
    into.current?.play("relay");
    expect(log).toEqual(["relay"]);
    log.length = 0;
    into.current?.say(["One 314.16", "", "Two"]);
    expect(log).toEqual(["cancel", "speak:One 3 14 point 16", "speak:Two"]);
    expect(rates.every((r) => r === VOICE_RATE)).toBe(true);
    expect(VOICE_RATE).toBeGreaterThanOrEqual(1.05);
    expect(VOICE_RATE).toBeLessThanOrEqual(1.1);
  });

  it("goes quiet when turned Off, except for a forced line", async () => {
    const log: string[] = [];
    const into: { current: AudioValue | null } = { current: null };
    render(
      <AudioProvider engine={fakeEngine(log)} speech={fakeSpeech(log)}>
        <Probe into={into} />
      </AudioProvider>,
    );
    const { act } = await import("@testing-library/react");
    act(() => into.current?.setOn(false));
    expect(log).toEqual(["cancel"]);
    log.length = 0;
    into.current?.play("tone");
    into.current?.say("Quiet.");
    expect(log).toEqual([]);
    into.current?.say("Asked for.", { force: true });
    expect(log).toEqual(["cancel", "speak:Asked for."]);
  });

  it("speaks the ready line once when turned back On", async () => {
    const log: string[] = [];
    const into: { current: AudioValue | null } = { current: null };
    render(
      <AudioProvider engine={fakeEngine(log)} speech={fakeSpeech(log)} readyLine="Ready.">
        <Probe into={into} />
      </AudioProvider>,
    );
    const { act } = await import("@testing-library/react");
    act(() => into.current?.setOn(false));
    log.length = 0;
    act(() => into.current?.setOn(true));
    expect(log.filter((l) => l === "unlock")).toHaveLength(1);
    expect(log).toContain("cancel");
    expect(log).toContain("speak:Ready.");
  });

  it("unlocks the engine once on the first press", async () => {
    const log: string[] = [];
    const user = userEvent.setup();
    render(
      <AudioProvider engine={fakeEngine(log)} speech={null}>
        <button type="button">Press</button>
      </AudioProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Press" }));
    await user.click(screen.getByRole("button", { name: "Press" }));
    expect(log.filter((l) => l === "unlock")).toHaveLength(1);
  });

  it("reports no speech when the browser cannot speak, and survives a broken speech", () => {
    const into: { current: AudioValue | null } = { current: null };
    const { unmount } = render(
      <AudioProvider engine={fakeEngine([])} speech={null}>
        <Probe into={into} />
      </AudioProvider>,
    );
    expect(into.current?.canSpeak).toBe(false);
    unmount();
    const broken: SpeechLike = {
      speak: () => {
        throw new Error("x");
      },
      cancel: () => {
        throw new Error("x");
      },
      getVoices: () => {
        throw new Error("x");
      },
    };
    const again: { current: AudioValue | null } = { current: null };
    render(
      <AudioProvider engine={fakeEngine([])} speech={broken}>
        <Probe into={again} />
      </AudioProvider>,
    );
    expect(again.current?.canSpeak).toBe(true);
    expect(() => again.current?.say("Hello.")).not.toThrow();
  });

  it("clears the speech once on unmount", () => {
    const log: string[] = [];
    const { unmount } = render(
      <AudioProvider engine={fakeEngine(log)} speech={fakeSpeech(log)}>
        <span>x</span>
      </AudioProvider>,
    );
    expect(log).toEqual([]);
    unmount();
    expect(log).toEqual(["cancel"]);
  });

  it("busy() is true only while Audio is On and the browser speaks or holds a line, and never throws", () => {
    const state = { speaking: false, pending: false };
    const speech: SpeechLike = {
      speak: () => {},
      cancel: () => {},
      getVoices: () => [],
      get speaking() {
        return state.speaking;
      },
      get pending() {
        return state.pending;
      },
    };
    const into: { current: AudioValue | null } = { current: null };
    render(
      <AudioProvider engine={fakeEngine([])} speech={speech}>
        <Probe into={into} />
      </AudioProvider>,
    );
    expect(into.current!.busy()).toBe(false);
    state.speaking = true;
    expect(into.current!.busy()).toBe(true);
    state.speaking = false;
    state.pending = true;
    expect(into.current!.busy()).toBe(true);
    state.speaking = true;
    act(() => into.current!.setOn(false));
    expect(into.current!.busy()).toBe(false);
  });

  it("busy() is false, with no throw, without a provider, without speech, and with odd speech", () => {
    const none: { current: AudioValue | null } = { current: null };
    render(<Probe into={none} />);
    expect(none.current!.busy()).toBe(false);
    const cases: Array<SpeechLike | null> = [
      null,
      { speak: () => {}, cancel: () => {}, getVoices: () => [] },
      {
        speak: () => {},
        cancel: () => {},
        getVoices: () => [],
        get speaking(): boolean {
          throw new Error("no");
        },
      },
    ];
    for (const speech of cases) {
      const into: { current: AudioValue | null } = { current: null };
      render(
        <AudioProvider engine={fakeEngine([])} speech={speech}>
          <Probe into={into} />
        </AudioProvider>,
      );
      expect(() => into.current!.busy()).not.toThrow();
      expect(into.current!.busy()).toBe(false);
    }
  });
});

describe("GV-4: the Audio switch", () => {
  it("is one switch for both, On at the start, and the word follows the state", async () => {
    const user = userEvent.setup();
    render(
      <AudioProvider engine={fakeEngine([])} speech={null}>
        <AudioSwitch label="Sound and words" onWord="Yes" offWord="No" className="host" />
      </AudioProvider>,
    );
    const box = screen.getByRole("switch", { name: "Sound and words" });
    expect(box).toBeChecked();
    expect(box.closest("label")).toHaveClass("host");
    expect(screen.getByText("Yes")).toHaveAttribute("aria-hidden", "true");
    await user.click(box);
    expect(box).not.toBeChecked();
    expect(screen.getByText("No")).toBeInTheDocument();
    await user.click(box);
    expect(box).toBeChecked();
  });
});
