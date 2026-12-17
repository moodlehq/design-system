/**
 * The drift check's findings as JSON (`--json`), for tools that act on them,
 * such as a skill proposing fixes. The markdown report and the CI annotations
 * are for people; this has the same findings as fields, so nothing has to
 * parse a sentence.
 */

import type { Problem } from '../check-generated';
import type { Section } from './drift-report';
import type { IgnoreEntry } from './figma-variants';

/** Bump when a field is renamed or removed. Adding fields does not need it. */
export const SCHEMA_VERSION = 1;

export function renderJson(
  problems: Problem[],
  sections: Section[],
  generatedAt: Date,
  ignored: IgnoreEntry[] = [],
): string {
  const errors = problems.filter((p) => p.severity !== 'warning').length;
  return JSON.stringify(
    {
      schemaVersion: SCHEMA_VERSION,
      generatedAt: generatedAt.toISOString(),
      summary: { errors, warnings: problems.length - errors },
      sections,
      findings: problems.map((p) => ({
        severity: p.severity ?? 'error',
        check: p.check,
        // A check added later may not set a kind yet; fall back to its name.
        kind: p.kind ?? p.check,
        component: p.component,
        prop: p.prop,
        values: p.values,
        file: p.file,
        source: p.source,
        message: p.message,
      })),
      ignored: ignored.map((e) => ({
        component: e.component,
        property: e.property,
        options: e.options,
        reason: e.reason,
      })),
    },
    null,
    2,
  );
}
