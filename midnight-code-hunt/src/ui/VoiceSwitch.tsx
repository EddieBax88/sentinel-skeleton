import { FIXED } from "../copy/strings";
import { TARGET_CLASS } from "./layout";
import { useVoice } from "./VoiceProvider";

/**
 * The one Voice control, built like the Sound control: a native checkbox with the role switch,
 * named "Voice". It is not drawn when the browser cannot speak.
 */
export function VoiceSwitch() {
  const { supported, on, setOn } = useVoice();
  if (!supported) return null;
  return (
    <label
      className={`${TARGET_CLASS} mch-voice inline-flex cursor-pointer items-center gap-2 font-label uppercase tracking-wide`}
    >
      <span>{FIXED.voiceLabel}</span>
      <input
        type="checkbox"
        role="switch"
        checked={on}
        onChange={(e) => setOn(e.target.checked)}
        className="h-5 w-5 accent-primary"
      />
      <span aria-hidden="true" className="text-muted">
        {on ? FIXED.soundOn : FIXED.soundOff}
      </span>
    </label>
  );
}

export default VoiceSwitch;
