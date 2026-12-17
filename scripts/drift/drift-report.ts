/**
 * Renders the drift check's findings as a markdown report, for reading locally
 * (scratch/drift-report.md). CI keeps the `::error` annotations, which show on
 * the PR, so the report is an addition to them and not a replacement.
 */

import type { Problem } from '../check-generated';
import type { IgnoreEntry } from './figma-variants';

/** One comparison the run attempted, and whether it ran. */
export interface Section {
  name: string;
  status: 'compared' | 'skipped';
  /** How many things were compared, or why the section was skipped. */
  detail: string;
}

/** What each check name means and how to fix it, in the order the report lists them. */
const CHECKS: Array<{ id: string; title: string; fix: string }> = [
  {
    id: 'drift-figma-code',
    title: 'Code Connect templates vs code props',
    fix: 'An error means the template sends a value the prop type rejects: fix the mapped value in the `.figma.ts` file, or add the value to the prop type. A warning means code accepts a value the template never sends: map it, or leave it if the design has no such option.',
  },
  {
    id: 'drift-figma-variants',
    title: 'Figma component sets vs Code Connect templates',
    fix: 'An error means Figma renamed or removed an option or property the template maps: update the `getEnum` key to the new Figma name. A warning means Figma has an option the template never maps: add it, or ask design whether it is intended.',
  },
  {
    id: 'drift-zeroheight-code',
    title: 'ZeroHeight variants and defaults vs code',
    fix: 'An error means the page lists a value the component rejects, or names the wrong default: edit the page in ZeroHeight, or change the prop type if the page is right. A warning means the component accepts a value the page never mentions: add it under Variants.',
  },
  {
    id: 'drift-zeroheight-storybook',
    title: 'ZeroHeight Storybook links',
    fix: 'The page links a story id no stories file defines. Edit the link on the page to the current id (the stories file title and export decide it), or restore the story.',
  },
  {
    id: 'drift-zeroheight-token',
    title: 'ZeroHeight token names',
    fix: 'The page names a `--mds-*` variable that is not in `tokens/css/` or a component stylesheet. Correct the name on the page, or request the token at https://design.moodle.com/. Do not add it to the repo by hand.',
  },
  {
    id: 'drift-storybook-index',
    title: 'Storybook vs repo',
    fix: 'The Storybook and the repo disagree on which stories exist. Rebuild or redeploy Storybook, or fix the stories file.',
  },
  {
    id: 'drift-storybook-manifest',
    title: 'Storybook docs',
    fix: 'The Storybook docs page for a component is incomplete: add a description (JSDoc on the component), or point `meta.component` at the real export so props can be read.',
  },
  {
    id: 'drift-storybook-zeroheight',
    title: 'ZeroHeight links vs the Storybook',
    fix: 'The page links a story the Storybook does not serve. Edit the link on the page to a story that exists.',
  },
];

/** "2026-12-17 10:34 (UTC+01:00)" in the machine's own time zone. CI runs in UTC, so it reads "UTC+00:00". */
export function localStamp(d: Date): string {
  const pad = (n: number): string => String(Math.abs(n)).padStart(2, '0');
  const offset = -d.getTimezoneOffset();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())} (UTC${offset < 0 ? '-' : '+'}${pad(Math.trunc(offset / 60))}:${pad(offset % 60)})`;
}

const isWarning = (p: Problem): boolean => p.severity === 'warning';

export function renderReport(
  problems: Problem[],
  sections: Section[],
  generatedAt: Date,
  ignored: IgnoreEntry[] = [],
): string {
  const errors = problems.filter((p) => !isWarning(p));
  const warnings = problems.filter(isWarning);
  const lines: string[] = [
    '# Drift report',
    '',
    `Generated ${localStamp(generatedAt)}.`,
    '',
    errors.length
      ? `**${errors.length} error(s) and ${warnings.length} warning(s).** The check fails.`
      : warnings.length
        ? `**No errors, ${warnings.length} warning(s).** The check passes.`
        : '**No drift found.**',
    '',
    '## What was compared',
    '',
    '| Comparison | Status | Detail |',
    '| --- | --- | --- |',
    ...sections.map((s) => `| ${s.name} | ${s.status} | ${s.detail} |`),
    '',
  ];

  const known = new Set(CHECKS.map((c) => c.id));
  const groups = [
    ...CHECKS,
    // A check added later still shows up, under its own name.
    ...[...new Set(problems.map((p) => p.check))]
      .filter((id) => !known.has(id))
      .map((id) => ({ id, title: id, fix: '' })),
  ];
  for (const { id, title, fix } of groups) {
    const mine = problems.filter((p) => p.check === id);
    if (!mine.length) continue;
    lines.push(`## ${title}`, '');
    if (fix) lines.push(`_How to fix: ${fix}_`, '');
    for (const [label, list] of [
      ['Errors', mine.filter((p) => !isWarning(p))],
      ['Warnings', mine.filter(isWarning)],
    ] as const) {
      if (!list.length) continue;
      lines.push(
        `**${label}**`,
        '',
        ...list.map(
          (p) => `- ${p.message}${p.source ? ` [Source](${p.source})` : ''}`,
        ),
        '',
      );
    }
  }
  if (ignored.length) {
    lines.push(
      '## Ignored by design',
      '',
      'These Figma options are not reported, because `scripts/drift/drift-ignore.json` says they are design helpers. Check the reasons still hold.',
      '',
      '| Component | Property | Options | Reason |',
      '| --- | --- | --- | --- |',
      ...ignored.map(
        (e) =>
          `| ${e.component} | ${e.property} | ${e.options?.join(', ') ?? 'all'} | ${e.reason} |`,
      ),
      '',
    );
  }
  return lines.join('\n');
}
