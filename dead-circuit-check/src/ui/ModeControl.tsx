import { FIXED } from "../copy/strings";
import { RadioChoice } from "./RadioChoice";

export type CalcMode = "live" | "step";

export interface ModeControlProps {
  value: CalcMode;
  onChange: (mode: CalcMode) => void;
}

/** Mode choice. "Live calculator" is first; "Work it step by step" is second. */
export function ModeControl({ value, onChange }: ModeControlProps) {
  return (
    <RadioChoice<CalcMode>
      label="Mode"
      options={[
        { value: "live", label: FIXED.modeLive, description: FIXED.modeLiveTip, title: FIXED.modeLiveTip },
        { value: "step", label: FIXED.modeStepByStep, description: FIXED.modeStepTip, title: FIXED.modeStepTip },
      ]}
      value={value}
      onChange={onChange}
      variant="segmented"
    />
  );
}

export default ModeControl;
