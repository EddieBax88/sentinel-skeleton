import "./ghost-voltage.css";
import { useAudio } from "./AudioProvider";

export interface AudioSwitchProps {
  /** The switch's name, supplied by the host. */
  label: string;
  /** The visible value shown beside the box while Audio is On. */
  onWord: string;
  /** The visible value shown beside the box while Audio is Off. */
  offWord: string;
  className?: string;
}

/** One switch that turns both the sound cues and the voice On or Off. */
export function AudioSwitch({ label, onWord, offWord, className = "" }: AudioSwitchProps) {
  const { on, setOn } = useAudio();
  return (
    <label className={`gv-audio ${className}`.trim()}>
      <span>{label}</span>
      <input type="checkbox" role="switch" checked={on} onChange={(e) => setOn(e.target.checked)} />
      <span aria-hidden="true" className="gv-audio-word">
        {on ? onWord : offWord}
      </span>
    </label>
  );
}

export default AudioSwitch;
