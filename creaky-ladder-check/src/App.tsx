import { useState } from "react";
import type { TickSource } from "@sentinel/trail-rung";
import { DRILLS } from "./logic/pack";
import { DrillScreen } from "./ui/DrillScreen";
import { FirstScreen } from "./ui/FirstScreen";

export interface AppProps {
  /** A test passes its own ticker. The browser uses the system one. */
  readonly ticker?: TickSource;
}

export default function App({ ticker }: AppProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const drill = DRILLS.find((d) => d.def.id === openId);
  if (drill === undefined) return <FirstScreen onOpen={setOpenId} />;
  return (
    <DrillScreen
      key={drill.def.id}
      drill={drill}
      onBack={() => setOpenId(null)}
      {...(ticker !== undefined ? { ticker } : {})}
    />
  );
}
