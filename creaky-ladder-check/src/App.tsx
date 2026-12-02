import { AudioProvider } from "@sentinel/ghost-voltage";
import { useState } from "react";
import type { TickSource } from "@sentinel/trail-rung";
import { DRILLS, firstCheckedDrill } from "./logic/pack";
import { DrillScreen } from "./ui/DrillScreen";
import { ThemeProvider } from "./ui/AppTheme";
import { FirstScreen } from "./ui/FirstScreen";
import { TopBar } from "./ui/TopBar";

export interface AppProps {
  /** A test passes its own ticker. The browser uses the system one. */
  readonly ticker?: TickSource;
}

export default function App({ ticker }: AppProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  // True while Ghost Voltage's run is on. It starts from the first screen's button.
  const [running, setRunning] = useState(false);
  const drill = DRILLS.find((d) => d.def.id === openId);
  const watch = () => {
    const checked = firstCheckedDrill();
    if (checked === undefined) return;
    setOpenId(checked.def.id);
    setRunning(true);
  };
  return (
    <ThemeProvider>
      <AudioProvider>
        <div className="clc-app">
          <div className="clc-night" aria-hidden="true">
            <div className="clc-grid" />
          </div>
          <TopBar />
          {drill === undefined ? (
            <FirstScreen onOpen={setOpenId} onWatch={watch} {...(ticker !== undefined ? { ticker } : {})} />
          ) : (
            <DrillScreen
              key={drill.def.id}
              drill={drill}
              onBack={() => {
                setRunning(false);
                setOpenId(null);
              }}
              running={running}
              onRunOver={() => setRunning(false)}
              {...(ticker !== undefined ? { ticker } : {})}
            />
          )}
        </div>
      </AudioProvider>
    </ThemeProvider>
  );
}
