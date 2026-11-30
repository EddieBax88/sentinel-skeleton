import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FIXED } from "../copy/strings";
import { speakable } from "../logic/speakable";

/** The part of the browser's speechSynthesis that the app uses. Tests give a fake one. */
export interface SpeechLike {
  speak(utterance: SpeechSynthesisUtterance): void;
  cancel(): void;
  getVoices(): SpeechSynthesisVoice[];
}

export interface VoiceValue {
  /** False when the browser cannot speak. The Voice switch is not drawn then. */
  readonly supported: boolean;
  readonly on: boolean;
  setOn(next: boolean): void;
  /** Speaks each non-empty line after clearing the line before. Silent while Off, unless forced. */
  say(lines: string | readonly string[], options?: { force?: boolean }): void;
}

/** Without a provider (a screen rendered alone) the browser cannot speak and every call does nothing. */
const SILENT: VoiceValue = { supported: false, on: false, setOn: () => {}, say: () => {} };

const VoiceContext = createContext<VoiceValue>(SILENT);

export function useVoice(): VoiceValue {
  return useContext(VoiceContext);
}

/** A little faster than the default, so Ghost Voltage sounds like a guide. Section numbers stay clear. */
export const VOICE_RATE = 1.08;

/** The browser's own speech, only when it also has the utterance constructor. Else null. */
function browserSpeech(): SpeechLike | null {
  if (typeof window === "undefined") return null;
  const synth = (window as { speechSynthesis?: SpeechLike }).speechSynthesis;
  if (synth === undefined || synth === null) return null;
  if (typeof (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance !== "function") {
    return null;
  }
  return synth;
}

/** The first English voice that lives on the device, else the first English voice, else none. */
function pickVoice(speech: SpeechLike): SpeechSynthesisVoice | undefined {
  let voices: SpeechSynthesisVoice[] = [];
  try {
    voices = speech.getVoices();
  } catch {
    return undefined;
  }
  const english = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
  return english.find((v) => v.localService) ?? english[0];
}

/**
 * Holds the Voice state in memory only: Off on every load, kept across screens because the
 * provider sits above them, and written nowhere. The speech comes from the browser's own
 * speechSynthesis, or from the `speech` prop in tests. `speech` null means the browser cannot speak.
 */
export function VoiceProvider({ children, speech }: { children: ReactNode; speech?: SpeechLike | null }) {
  const active = useMemo<SpeechLike | null>(() => (speech === undefined ? browserSpeech() : speech), [speech]);
  const [on, setOnState] = useState(false);
  const onRef = useRef(false);

  const speak = useCallback(
    (lines: string | readonly string[]) => {
      if (active === null) return;
      const list = (typeof lines === "string" ? [lines] : lines).filter((line) => line !== "");
      try {
        active.cancel();
        if (list.length === 0) return;
        const voice = pickVoice(active);
        for (const line of list) {
          const utterance = new SpeechSynthesisUtterance(speakable(line));
          if (voice !== undefined) utterance.voice = voice;
          utterance.lang = voice !== undefined ? voice.lang : "en-US";
          utterance.rate = VOICE_RATE;
          active.speak(utterance);
        }
      } catch {
        // Stay quiet.
      }
    },
    [active],
  );

  const say = useCallback(
    (lines: string | readonly string[], options?: { force?: boolean }) => {
      if (!onRef.current && options?.force !== true) return;
      speak(lines);
    },
    [speak],
  );

  const setOn = useCallback(
    (next: boolean) => {
      onRef.current = next;
      setOnState(next);
      if (next) {
        speak(FIXED.voiceReady);
        return;
      }
      try {
        active?.cancel();
      } catch {
        // Stay quiet.
      }
    },
    [active, speak],
  );

  useEffect(
    () => () => {
      try {
        active?.cancel();
      } catch {
        // Stay quiet.
      }
    },
    [active],
  );

  const value = useMemo<VoiceValue>(
    () => ({ supported: active !== null, on, setOn, say }),
    [active, on, setOn, say],
  );
  return <VoiceContext.Provider value={value}>{children}</VoiceContext.Provider>;
}
