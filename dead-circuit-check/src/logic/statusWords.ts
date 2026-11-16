// Which status words go with which rule. Pure. The words live in copy/strings.ts.

import { STATUS_WORDS, type StatusRule } from "../copy/strings";
import type { Status } from "./calc/result";

export type { StatusRule };

/** Part of a result: the main fill result, a conductor against a minimum, a breaker against a maximum. */
export function ruleForPart(kind: "box" | "conduit" | "motor", partId: string): StatusRule {
  if (kind === "motor") return partId === "breaker" ? "max" : partId === "conductors" ? "min" : "limit";
  return "limit";
}

/** Size chips: conductor sizes use the minimum rule, breaker sizes the maximum rule, box and conduit "fit". */
export function ruleForSet(set: string): StatusRule {
  if (set === "conductor") return "min";
  if (set === "breaker") return "max";
  return "fit";
}

export function statusWord(rule: StatusRule, status: Status): string {
  return STATUS_WORDS[rule][status];
}
