import { describe, expect, it } from 'vitest';

import { renderJson, SCHEMA_VERSION } from './drift-json';

const at = new Date('2026-12-17T02:30:00Z');

describe('renderJson', () => {
  it('has a version, a summary and every finding as fields', () => {
    const out = JSON.parse(
      renderJson(
        [
          {
            check: 'drift-figma-variants',
            kind: 'figma-option-unmapped',
            severity: 'warning',
            component: 'Badge',
            prop: 'Icon',
            values: ['None'],
            file: 'components/badge/Badge.figma.ts',
            source: 'https://www.figma.com/design/x?node-id=1-2',
            message: 'prose',
          },
          { check: 'drift-figma-code', message: 'bad value' },
        ],
        [{ name: 'A', status: 'compared', detail: '1' }],
        at,
        [{ component: 'Input', property: 'isInvalid', reason: 'why' }],
      ),
    );
    expect(out.schemaVersion).toBe(SCHEMA_VERSION);
    expect(out.generatedAt).toBe('2026-12-17T02:30:00.000Z');
    expect(out.summary).toEqual({ errors: 1, warnings: 1 });
    expect(out.findings[0]).toMatchObject({
      severity: 'warning',
      kind: 'figma-option-unmapped',
      component: 'Badge',
      values: ['None'],
      file: 'components/badge/Badge.figma.ts',
    });
    expect(out.ignored[0]).toMatchObject({ component: 'Input', reason: 'why' });
  });

  it('defaults severity to error and kind to the check name', () => {
    const [f] = JSON.parse(
      renderJson([{ check: 'drift-x', message: 'm' }], [], at),
    ).findings;
    expect(f.severity).toBe('error');
    expect(f.kind).toBe('drift-x');
  });
});
