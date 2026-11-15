import type { FounderNote } from "../data/types";

// Standing note and breaker explanation line, from the Data_Set. Always shown when present.

export interface MotorNotesProps {
  standingNote: FounderNote | null;
  breakerExplanation: FounderNote | null;
}

function Note({ note, testId }: { note: FounderNote; testId: string }) {
  return (
    <p data-testid={testId} className="text-ink">
      {note.text}
      {note.citations.length > 0 ? (
        <span className="ml-1 text-sm">({note.citations.join("; ")})</span>
      ) : null}
    </p>
  );
}

export function MotorNotes({ standingNote, breakerExplanation }: MotorNotesProps) {
  if (standingNote === null && breakerExplanation === null) return null;
  return (
    <div data-testid="motor-notes" className="flex flex-col gap-2">
      {standingNote !== null ? <Note note={standingNote} testId="standing-note" /> : null}
      {breakerExplanation !== null ? (
        <Note note={breakerExplanation} testId="breaker-explanation" />
      ) : null}
    </div>
  );
}
