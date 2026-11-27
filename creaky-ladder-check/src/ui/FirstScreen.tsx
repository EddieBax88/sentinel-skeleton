import { FIXED, READER } from "../copy/strings";
import { DRILLS } from "../logic/pack";

export interface FirstScreenProps {
  readonly onOpen: (id: string) => void;
}

export function FirstScreen({ onOpen }: FirstScreenProps) {
  return (
    <main className="clc-page">
      <h1 className="font-label text-2xl font-bold text-ink md:text-3xl">{FIXED.pageTitle}</h1>
      <p>{FIXED.firstSentence}</p>
      <p className="clc-method">{FIXED.methodName}</p>
      <div className="clc-row" role="group" aria-label={READER.drillList}>
        {DRILLS.map((d) => (
          <button key={d.def.id} type="button" className="clc-button" onClick={() => onOpen(d.def.id)}>
            {d.def.label}
          </button>
        ))}
      </div>
    </main>
  );
}
