import { LABELS } from "../copy/strings";
import type { FounderNote } from "../data/types";

// Standing note and breaker explanation line, from the Data_Set, together in one framed callout.
// Always visible when the motor calculator is shown. Not collapsible.

export interface MotorNotesProps {
  standingNote: FounderNote | null;
  breakerExplanation: FounderNote | null;
}

function Note({ note, testId }: { note: FounderNote; testId: string }) {
  return (
    <p data-testid={testId} className="text-ink">
      {note.text}
      {note.citations.length > 0 ? (
        <span className="ml-1 text-sm" data-testid={`${testId}-citations`}>
          ({note.citations.join("; ")})
        </span>
      ) : null}
    </p>
  );
}

export function MotorNotes({ standingNote, breakerExplanation }: MotorNotesProps) {
  if (standingNote === null && breakerExplanation === null) return null;
  return (
    <section
      aria-labelledby="motor-notes-heading"
      data-testid="motor-notes"
      className="flex flex-col gap-2 rounded-md border-2 border-primary bg-surface p-4"
    >
      <h3 id="motor-notes-heading" className="text-base font-semibold text-ink">
        {LABELS.motorNotesHeading}
      </h3>
      {standingNote !== null ? <Note note={standingNote} testId="standing-note" /> : null}
      {breakerExplanation !== null ? (
        <Note note={breakerExplanation} testId="breaker-explanation" />
      ) : null}
    </section>
  );
}
