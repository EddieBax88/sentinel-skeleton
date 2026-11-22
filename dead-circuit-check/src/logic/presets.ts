import type { Fields } from "./fields";

export interface PresetLike {
  readonly id: string;
  readonly fields: Fields | null | undefined;
  readonly liveOnly?: boolean;
}

function hasButton(item: PresetLike): boolean {
  return item.fields !== null && item.fields !== undefined;
}

/** The first Preset that has a button (fields not null), or undefined when none has. */
export function firstPreset<T extends PresetLike>(items: readonly T[]): T | undefined {
  return items.find(hasButton);
}

/** The Presets that Step_By_Step offers: a button and not liveOnly. */
export function stepPresets<T extends PresetLike>(items: readonly T[]): T[] {
  return items.filter((item) => hasButton(item) && item.liveOnly !== true);
}
