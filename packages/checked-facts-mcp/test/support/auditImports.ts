/** A file to scan: a repository-relative path and its text. */
export type ScanFile = { readonly path: string; readonly text: string };

export type AuditImportFinding = {
  /** Path of the scanned file that holds the import. */
  readonly file: string;
  /** The module specifier exactly as written. */
  readonly specifier: string;
  /** Path of the audit file the specifier names. */
  readonly auditFile: string;
};

/** Matches termPack.<anything>.audit.ts as the last path segment. */
export const AUDIT_FILE_PATTERN = /(^|[\\/])termPack\.[^\\/]+\.audit\.ts$/;

export function isAuditPath(path: string): boolean {
  return AUDIT_FILE_PATTERN.test(path);
}

function lastSegment(path: string): string {
  const parts = path.split(/[\\/]/);
  return parts[parts.length - 1] ?? "";
}

/** File name without its final .ts extension, for example "termPack.xx.audit". */
function auditBase(path: string): string {
  return lastSegment(path).replace(/\.ts$/, "");
}

// A specifier is the quoted string after `from`, `import`, `import(`, or `require(`.
// This covers static imports, side-effect imports, re-exports (`export ... from`),
// dynamic imports, and require calls, including ones split over several lines.
const SPECIFIER = /\b(?:from|import|require)\s*\(?\s*(["'`])([^"'`\r\n]+)\1/g;

/**
 * Pure. Reports every import, re-export, dynamic import, or require in `files`
 * whose specifier's final path segment, with any extension, names an audit file.
 * Audit files are those in `auditPaths` plus any entry of `files` whose path matches
 * termPack.*.audit.ts. Audit files themselves are never scanned.
 */
export function findAuditImports(
  files: readonly ScanFile[],
  auditPaths: readonly string[] = [],
): AuditImportFinding[] {
  const audits = new Map<string, string>();
  for (const p of [...auditPaths, ...files.map((f) => f.path).filter(isAuditPath)]) {
    audits.set(auditBase(p), p);
  }
  const findings: AuditImportFinding[] = [];
  if (audits.size === 0) return findings;
  for (const file of files) {
    if (isAuditPath(file.path) || auditPaths.includes(file.path)) continue;
    for (const match of file.text.matchAll(SPECIFIER)) {
      const specifier = match[2] ?? "";
      const segment = lastSegment(specifier);
      for (const [base, auditFile] of audits) {
        if (segment === base || segment.startsWith(`${base}.`)) {
          findings.push({ file: file.path, specifier, auditFile });
        }
      }
    }
  }
  return findings;
}
