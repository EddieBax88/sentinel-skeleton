import { gradeTrail, validateCodeTrail, type TrailStep, type UserPick } from "@sentinel/skeleton-core";
import type { BookMarker } from "@sentinel/book-map";
import type { StepState, SweepFrame } from "@sentinel/trail-rung";
import { FIXED } from "../copy/strings";
import { LADDER_DRILLS, type LadderDrill } from "../data/ladderDrills";

/** The rung has one contact for the keyword and one for each pick of the leg. */
export const CONTACT_COUNT = 5;

export const CONTACT_LABELS: readonly string[] = [
  FIXED.contactKeyword,
  FIXED.contactIndex,
  FIXED.contactSection,
  FIXED.contactSection,
  FIXED.contactSection,
];

/** Checked once, when the module loads. The core validator decides; a drill that fails is not listed. */
export const DRILLS: readonly LadderDrill[] = LADDER_DRILLS.filter((d) => validateCodeTrail(d.def).ok);

/** One button of the pick area. The pick is `value`; `note` is shown beside it and is never picked. */
export interface PickOption {
  readonly value: string;
  readonly note?: string;
}

/** The option list of one contact, in data order. */
export function optionsAt(drill: LadderDrill, position: number): readonly PickOption[] {
  if (position === 0) return drill.keywordOptions.map((value) => ({ value }));
  if (position === 1) return drill.indexOptions.map((o) => ({ value: o.words, note: o.reference }));
  const list = drill.sectionOptions[position - 2] ?? [];
  return list.map((o) => (o.heading !== undefined ? { value: o.value, note: o.heading } : { value: o.value }));
}

function legOf(drill: LadderDrill): readonly TrailStep[] {
  return drill.def.trails[0].legs[0] ?? [];
}

/** The picks after the keyword, with the level of each place taken from the leg. */
function legPicks(drill: LadderDrill, picks: readonly string[]): UserPick[] {
  const leg = legOf(drill);
  return picks.slice(1).map((value, i) => ({ level: leg[i]?.level ?? "section", value }));
}

/** True when `value` is right for the next contact. The core grades the leg; the keyword is compared apart. */
export function isRightPick(drill: LadderDrill, picks: readonly string[], value: string): boolean {
  const position = picks.length;
  if (position >= CONTACT_COUNT) return false;
  if (position === 0) return value === drill.def.trails[0].keyword;
  const tried = legPicks(drill, [...picks, value]);
  return gradeTrail(drill.def, tried).stepResults[position - 1]?.verdict === "correct";
}

/** True when the keyword and the whole leg are right. The light is lit only then. */
export function isMatched(drill: LadderDrill, picks: readonly string[]): boolean {
  if (picks.length !== CONTACT_COUNT) return false;
  if (picks[0] !== drill.def.trails[0].keyword) return false;
  return gradeTrail(drill.def, legPicks(drill, picks)).matched;
}

export interface Contact {
  readonly position: number;
  readonly label: string;
  readonly state: StepState;
  readonly pickText?: string;
}

/** A picked contact is closed. Every other contact is open. */
export function contactsFor(picks: readonly string[]): readonly Contact[] {
  return CONTACT_LABELS.map((label, i) => {
    const pickText = picks[i];
    return pickText !== undefined
      ? { position: i + 1, label, state: "closed" as const, pickText }
      : { position: i + 1, label, state: "open" as const };
  });
}

/** One marker for each contact. A marker is lit only when its contact is drawn closed in the frame. */
export function bookMarkers(contacts: readonly Contact[], frame: Pick<SweepFrame, "drawn">): readonly BookMarker[] {
  return contacts.map((c, i) => {
    const drawn = frame.drawn[i] ?? c.state;
    const marker: BookMarker = { key: `c${c.position}`, label: c.label, lit: drawn === "closed" };
    return c.pickText !== undefined ? { ...marker, value: c.pickText } : marker;
  });
}

/** The first drill the pack owner has checked, or undefined when none is checked. */
export function firstCheckedDrill(drills: readonly LadderDrill[] = DRILLS): LadderDrill | undefined {
  return drills.find((d) => d.owner_checked);
}

/** The right path of a drill, contact by contact: the keyword, then each place of the leg. */
export function rightPicks(drill: LadderDrill): readonly string[] {
  return [drill.def.trails[0].keyword, ...legOf(drill).map((step) => step.value)];
}
