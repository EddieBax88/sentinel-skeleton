import {
  validateTermPack,
  validateTermPackAudit,
  type AuditRecord,
  type TermPack,
  type TermStatus,
} from "@sentinel/skeleton-core";
import { log } from "./io/log";
import type { PackPair } from "./sources";

// The term index. It is built once at startup. It keeps only Usable_Packs (both
// validators pass) and holds no term, wording, label or Read_At of its own.

export type TermHit = {
  readonly status: TermStatus;
  readonly wording: string | undefined;
  readonly editionLabel: string;
  readonly language: string;
  readonly packPath: string;
  readonly sourceTitle: string;
  /** From the audit record of a found entry. Undefined for other statuses. */
  readonly readAt: string | undefined;
};

export type TermIndex = {
  /** Checked entries of any status whose English term equals the given term. */
  query(trimmedTerm: string): TermHit[];
};

function failureText(result: unknown): string {
  const failures = (result as { failures?: readonly { field: string; message: string }[] }).failures ?? [];
  return failures.map((f) => `${f.field}: ${f.message}`).join("; ");
}

export function buildTermIndex(pairs: readonly PackPair[]): TermIndex {
  const kept: PackPair[] = [];
  for (const pair of pairs) {
    try {
      const packResult = validateTermPack(pair.pack);
      if (!packResult.ok) {
        log(`term index: dropped ${pair.packPath}: ${failureText(packResult)}`);
        continue;
      }
      const auditResult = validateTermPackAudit(pair.pack, pair.audit);
      if (!auditResult.ok) {
        log(`term index: dropped ${pair.packPath}: audit ${pair.auditPath}: ${failureText(auditResult)}`);
        continue;
      }
      kept.push(pair);
    } catch (cause) {
      log(`term index: dropped ${pair.packPath}`, cause);
    }
  }

  return {
    query(trimmedTerm: string): TermHit[] {
      const hits: TermHit[] = [];
      for (const pair of kept) {
        const pack: TermPack = pair.pack;
        for (const entry of pack.entries) {
          if (entry.english !== trimmedTerm || entry.checked !== true) continue;
          const record =
            entry.status === "found"
              ? pair.audit.find((r) => r.english === entry.english)
              : undefined;
          hits.push({
            status: entry.status,
            wording: entry.wording,
            editionLabel: pack.editionLabel,
            language: pack.language,
            packPath: pair.packPath,
            sourceTitle: pack.sourceTitle,
            readAt: record?.readAt,
          });
        }
      }
      return hits;
    },
  };
}
