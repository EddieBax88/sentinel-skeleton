import { FIXED } from "../copy/strings";
import { TARGET_CLASS } from "./layout";
import { useSound } from "./SoundProvider";

/**
 * The one Sound control. A native checkbox with the role switch, named "Sound". The visible
 * value word is hidden from assistive technology, because the checked state already says it.
 */
export function SoundSwitch() {
  const { on, setOn } = useSound();
  return (
    <label
      className={`${TARGET_CLASS} inline-flex cursor-pointer items-center gap-2 font-label uppercase tracking-wide`}
    >
      <span>{FIXED.soundLabel}</span>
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
