import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createSoundEngine, type SoundCue, type SoundEngine } from "./soundCues";
import { speakable } from "./speakable";

/** The part of the browser's speechSynthesis that the package uses. Tests give a fake one. */
export interface SpeechLike {
  speak(utterance: SpeechSynthesisUtterance): void;
  cancel(): void;
  getVoices(): SpeechSynthesisVoice[];
  /** True while a line is being spoken. Read by busy(). */
  readonly speaking?: boolean;
  /** True while lines wait in line. Read by busy(). */
  readonly pending?: boolean;
}

export interface AudioValue {
  readonly on: boolean;
  setOn(next: boolean): void;
  /** False when the browser cannot speak. The sound cues still work then. */
  readonly canSpeak: boolean;
  /** Plays one sound cue. Silent while Off. */
  play(cue: SoundCue): void;
  /** Speaks each non-empty line after clearing the line before. Silent while Off, unless forced. */
  say(lines: string | readonly string[], options?: { force?: boolean }): void;
  /** True while the browser is still speaking a line or has one waiting. False while Off or when it cannot speak. */
  busy(): boolean;
}

/** Without a provider (a screen rendered alone) Audio is Off and every call does nothing. */
const SILENT: AudioValue = { on: false, setOn: () => {}, canSpeak: false, play: () => {}, say: () => {}, busy: () => false };

const AudioContextValue = createContext<AudioValue>(SILENT);

export function useAudio(): AudioValue {
  return useContext(AudioContextValue);
}

/** A little faster than the default. Section numbers stay clear. */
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

export interface AudioProviderProps {
  children: ReactNode;
  /** A seam for tests. The default engine is made once. */
  engine?: SoundEngine;
  /** Undefined means the browser's own speech. Null means the browser cannot speak. */
  speech?: SpeechLike | null;
  /** Spoken when the reader turns Audio On. The host supplies it. */
  readyLine?: string;
}

/**
 * One Audio state for the sound cues and the voice. It starts On at every load, lives in memory
 * only, and is written nowhere. The first press or key unlocks the sound engine.
 */
export function AudioProvider({ children, engine, speech, readyLine }: AudioProviderProps) {
  const own = useMemo(() => createSoundEngine(), []);
  const active = engine ?? own;
  const voice = useMemo<SpeechLike | null>(() => (speech === undefined ? browserSpeech() : speech), [speech]);
  const [on, setOnState] = useState(true);
  const onRef = useRef(true);

  useEffect(() => {
    const first = () => {
      if (onRef.current) {
        try {
          active.unlock();
        } catch {
          // Stay silent.
        }
      }
      document.removeEventListener("pointerdown", first, true);
      document.removeEventListener("keydown", first, true);
    };
    document.addEventListener("pointerdown", first, true);
    document.addEventListener("keydown", first, true);
    return () => {
      document.removeEventListener("pointerdown", first, true);
      document.removeEventListener("keydown", first, true);
    };
  }, [active]);

  const speak = useCallback(
    (lines: string | readonly string[]) => {
      if (voice === null) return;
      const list = (typeof lines === "string" ? [lines] : lines).filter((line) => line !== "");
      try {
        voice.cancel();
        if (list.length === 0) return;
        const picked = pickVoice(voice);
        for (const line of list) {
          const utterance = new SpeechSynthesisUtterance(speakable(line));
          if (picked !== undefined) utterance.voice = picked;
          utterance.lang = picked !== undefined ? picked.lang : "en-US";
          utterance.rate = VOICE_RATE;
          voice.speak(utterance);
        }
      } catch {
        // Stay quiet.
      }
    },
    [voice],
  );

  const say = useCallback(
    (lines: string | readonly string[], options?: { force?: boolean }) => {
      if (!onRef.current && options?.force !== true) return;
      speak(lines);
    },
    [speak],
  );

  const busy = useCallback(() => {
    if (!onRef.current || voice === null) return false;
    try {
      return voice.speaking === true || voice.pending === true;
    } catch {
      return false;
    }
  }, [voice]);

  const play = useCallback(
    (cue: SoundCue) => {
      if (!onRef.current) return;
      try {
        active.play(cue);
      } catch {
        // Stay silent.
      }
    },
    [active],
  );

  const setOn = useCallback(
    (next: boolean) => {
      onRef.current = next;
      setOnState(next);
      if (next) {
        try {
          active.unlock();
        } catch {
          // Stay silent.
        }
        if (readyLine !== undefined) speak(readyLine);
        return;
      }
      try {
        voice?.cancel();
      } catch {
        // Stay quiet.
      }
    },
    [active, voice, readyLine, speak],
  );

  useEffect(
    () => () => {
      try {
        voice?.cancel();
      } catch {
        // Stay quiet.
      }
    },
    [voice],
  );

  const value = useMemo<AudioValue>(
    () => ({ on, setOn, canSpeak: voice !== null, play, say, busy }),
    [on, setOn, voice, play, say, busy],
  );
  return <AudioContextValue.Provider value={value}>{children}</AudioContextValue.Provider>;
}

export default AudioProvider;
