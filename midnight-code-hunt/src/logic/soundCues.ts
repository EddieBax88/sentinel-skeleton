/** The three sounds of the trail rung. */
export type SoundCue = "relay" | "tone" | "drop";

/** Makes the cues. `unlock` runs inside a user gesture; `play` never throws. */
export interface SoundEngine {
  unlock(): void;
  play(cue: SoundCue): void;
}

/** The part of the window the engine reads. A test passes its own. */
export interface AudioHost {
  readonly AudioContext?: new () => AudioContext;
}

/**
 * Web Audio only. It loads no file and opens no network connection. No audio object exists until
 * the first `unlock` or `play`, and a missing or failing audio context makes both do nothing.
 */
export function createSoundEngine(host: AudioHost | undefined = typeof window === "undefined" ? undefined : window): SoundEngine {
  let ctx: AudioContext | undefined;

  const context = (): AudioContext | undefined => {
    if (ctx === undefined) {
      const Ctor = host?.AudioContext;
      if (Ctor === undefined) return undefined;
      ctx = new Ctor();
    }
    return ctx;
  };

  /** A gain node that starts at `peak` and falls to silence over `seconds`. */
  const decay = (c: AudioContext, at: number, peak: number, seconds: number): GainNode => {
    const gain = c.createGain();
    gain.gain.setValueAtTime(peak, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    gain.connect(c.destination);
    return gain;
  };

  const relay = (c: AudioContext): void => {
    const at = c.currentTime;
    const length = Math.max(1, Math.floor(c.sampleRate * 0.04));
    const buffer = c.createBuffer(1, length, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const noise = c.createBufferSource();
    noise.buffer = buffer;
    const band = c.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 2200;
    noise.connect(band);
    band.connect(decay(c, at, 0.5, 0.04));
    noise.start(at);
    const thump = c.createOscillator();
    thump.type = "sine";
    thump.frequency.value = 160;
    thump.connect(decay(c, at, 0.4, 0.04));
    thump.start(at);
    thump.stop(at + 0.05);
  };

  const tone = (c: AudioContext): void => {
    const at = c.currentTime;
    const osc = c.createOscillator();
    osc.type = "sine";
    osc.frequency.value = 880;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(0.3, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.35);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(at);
    osc.stop(at + 0.36);
  };

  const drop = (c: AudioContext): void => {
    const at = c.currentTime;
    const osc = c.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(220, at);
    osc.frequency.exponentialRampToValueAtTime(60, at + 0.3);
    const low = c.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 400;
    osc.connect(low);
    low.connect(decay(c, at, 0.5, 0.3));
    osc.start(at);
    osc.stop(at + 0.31);
  };

  return {
    unlock() {
      try {
        const c = context();
        if (c !== undefined && c.state === "suspended") void c.resume();
      } catch {
        // Stay silent.
      }
    },
    play(cue) {
      try {
        const c = context();
        if (c === undefined) return;
        if (cue === "relay") relay(c);
        else if (cue === "tone") tone(c);
        else drop(c);
      } catch {
        // Stay silent.
      }
    },
  };
}
