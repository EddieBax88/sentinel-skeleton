// The shared guide of the Sentinel apps: the drawing and its speech bubble row, one Audio switch
// for the sound cues and the voice, and the two-app pill.
export { GhostGuide, type GhostMood } from "./GhostGuide";
export { GhostSays, type GhostSaysProps } from "./GhostSays";
export { AudioProvider, useAudio, VOICE_RATE, type AudioProviderProps, type AudioValue, type SpeechLike } from "./AudioProvider";
export { AudioSwitch, type AudioSwitchProps } from "./AudioSwitch";
export { AppSwitcher, type AppSwitcherProps, type SwitcherApp } from "./AppSwitcher";
export { createSoundEngine, type AudioHost, type SoundCue, type SoundEngine } from "./soundCues";
export { speakable } from "./speakable";
