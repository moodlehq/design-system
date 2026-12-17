import { describe, expect, it } from 'vitest';

import { renderReport, type Section } from './drift-report';

const at = new Date('2026-12-16T10:30:00Z');
const sections: Section[] = [
  { name: 'Figma vs code', status: 'compared', detail: '38 templates' },
  { name: 'ZeroHeight', status: 'skipped', detail: 'no credentials' },
];

describe('renderReport', () => {
  it('says so when there is no drift', () => {
    const md = renderReport([], sections, at);
    expect(md).toContain('**No drift found.**');
    expect(md).toContain('| ZeroHeight | skipped | no credentials |');
    // The stamp uses the machine's time zone, so only its shape is stable.
    expect(md).toMatch(
      /Generated \d{4}-\d\d-\d\d \d\d:\d\d \(UTC[+-]\d\d:\d\d\)\./,
    );
  });

  it('counts, groups and links problems, and passes on warnings alone', () => {
    const md = renderReport(
      [
        { check: 'drift-figma-code', message: 'bad value' },
        { check: 'drift-figma-code', severity: 'warning', message: 'unused' },
        {
          check: 'drift-zeroheight-storybook',
          message: 'dead link',
          source: 'https://zh/page',
        },
        { check: 'drift-new', message: 'later check' },
      ],
      sections,
      at,
    );
    expect(md).toContain('**3 error(s) and 1 warning(s).** The check fails.');
    expect(md).toContain('**Errors**\n\n- bad value');
    expect(md).toContain('**Warnings**\n\n- unused');
    expect(md).toContain('- dead link [Source](https://zh/page)');
    // A check with no entry in the table still gets its own group.
    expect(md).toContain('## drift-new');
    expect(
      renderReport(
        [{ check: 'drift-figma-code', severity: 'warning', message: 'w' }],
        sections,
        at,
      ),
    ).toContain('The check passes.');
  });

  it('lists the ignored entries with their reasons', () => {
    const md = renderReport([], sections, at, [
      { component: 'Pagination', property: 'Total pages', reason: 'helper' },
    ]);
    expect(md).toContain('| Pagination | Total pages | all | helper |');
  });
});
