import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  apiSource,
  checkFigmaVariants,
  compareFigmaVariants,
  figmaNodeRef,
  FigmaUnavailableError,
  fixtureSource,
  parseIgnores,
  parseVariantNames,
  readTemplateEnums,
} from './figma-variants';

const fixture = JSON.parse(
  readFileSync(
    resolve('scripts/drift/fixtures/figma-component-sets.json'),
    'utf-8',
  ),
) as Record<string, string[]>;

const tooltipTemplate = readFileSync(
  resolve('components/tooltip/Tooltip.figma.ts'),
  'utf-8',
);

describe('figmaNodeRef', () => {
  it('turns a node-id URL into the API form', () => {
    expect(
      figmaNodeRef(
        'https://www.figma.com/design/bPRkRtSszcbWw9f9p9rXvA/Moodle-Design-System?node-id=11558-438',
      ),
    ).toEqual({ fileKey: 'bPRkRtSszcbWw9f9p9rXvA', nodeId: '11558:438' });
  });
  it('returns undefined without a node id', () => {
    expect(figmaNodeRef('https://www.figma.com/design/abc/x')).toBeUndefined();
  });
});

describe('parseVariantNames', () => {
  it('collects the options of each property', () => {
    expect(parseVariantNames(fixture['11558:438'])).toEqual(
      new Map([
        ['Placement', ['Bottom', 'Left', 'Right', 'Top']],
        ['Variant', ['Dark', 'Light']],
      ]),
    );
  });
  it('keeps a comma that belongs to an option', () => {
    expect(
      parseVariantNames(['Size=md, large (default), State=On']).get('Size'),
    ).toEqual(['md, large (default)']);
  });
});

describe('readTemplateEnums', () => {
  it('reads the option names a template maps', () => {
    expect(readTemplateEnums(tooltipTemplate)).toEqual(
      new Map([
        ['Placement', ['Bottom', 'Left', 'Right', 'Top']],
        ['Variant', ['Dark', 'Light']],
      ]),
    );
  });
  it('ignores enums read from a nested instance', () => {
    const t = `const i = figma.selectedInstance.findInstance('Icon').getEnum('Name', { A: 'a' });`;
    expect(readTemplateEnums(t).size).toBe(0);
  });
});

describe('compareFigmaVariants', () => {
  const figma = parseVariantNames(fixture['11558:438']);
  const mapped = readTemplateEnums(tooltipTemplate);
  const run = (m = mapped, f = figma) =>
    compareFigmaVariants('Tooltip', 'Tooltip.figma.ts', m, f);

  it('finds no drift when the template matches Figma', () => {
    expect(run()).toEqual([]);
  });
  it('warns about a Figma option the template never maps', () => {
    const f = new Map(figma).set('Variant', ['Dark', 'Light', 'Warning']);
    const [p] = run(mapped, f);
    expect(p.severity).toBe('warning');
    expect(p.message).toContain('"Warning"');
  });
  it('errors on an option Figma renamed', () => {
    const f = new Map(figma).set('Variant', ['Dark', 'Subtle']);
    const problems = run(mapped, f);
    expect(problems.find((p) => p.severity !== 'warning')?.message).toContain(
      '"Light", which Figma no longer has',
    );
  });
  it('errors on a property Figma no longer has', () => {
    const f = new Map(figma);
    f.delete('Placement');
    expect(run(mapped, f)[0].message).toContain('"Placement"');
  });
  it('treats a case change as a break, as Code Connect does', () => {
    const f = new Map(figma).set('Variant', ['dark', 'light']);
    expect(run(mapped, f).some((p) => p.severity !== 'warning')).toBe(true);
  });
  it('does not warn about unmapped CSS interaction states', () => {
    const m = new Map([['State', ['Disabled']]]);
    const f = new Map([['State', ['Default', 'Disabled', 'Focus', 'Hover']]]);
    expect(compareFigmaVariants('Input', 'Input.figma.ts', m, f)).toEqual([]);
  });
  it('still warns about a State option that is not a CSS state', () => {
    const m = new Map([['State', ['Checked']]]);
    const f = new Map([['State', ['Checked', 'Hover', 'Unchecked']]]);
    const [p] = compareFigmaVariants('Checkbox', 'Checkbox.figma.ts', m, f);
    expect(p.message).toContain('"Unchecked"');
    expect(p.message).not.toContain('"Hover"');
  });
  it('still errors on a stale State option', () => {
    const m = new Map([['State', ['Hover', 'Disabled']]]);
    const f = new Map([['State', ['Hover']]]);
    const [p] = compareFigmaVariants('Input', 'Input.figma.ts', m, f);
    expect(p.severity).toBeUndefined();
    expect(p.message).toContain('"Disabled"');
  });
  it('does not hide an unmapped off option', () => {
    const m = new Map([['Selected', ['Yes']]]);
    const f = new Map([['Selected', ['No', 'Yes']]]);
    expect(
      compareFigmaVariants('NavPill', 'NavPill.figma.ts', m, f)[0].message,
    ).toContain('"No"');
  });
  it('skips a node with no variants', () => {
    expect(run(mapped, new Map())).toEqual([]);
  });
});

describe('checkFigmaVariants', () => {
  const template = {
    component: 'Tooltip',
    template: tooltipTemplate,
    figmaNode:
      'https://www.figma.com/design/bPRkRtSszcbWw9f9p9rXvA/Moodle-Design-System?node-id=11558-438',
  };
  it('compares a template with the saved Tooltip component set', async () => {
    const r = await checkFigmaVariants(
      [template],
      fixtureSource(fixture),
      () => 'Tooltip.figma.ts',
    );
    expect(r.problems).toEqual([]);
    expect(r.compared).toBe(1);
  });
  it('skips a node the source has no data for', async () => {
    const r = await checkFigmaVariants(
      [template],
      fixtureSource({}),
      () => 'Tooltip.figma.ts',
    );
    expect(r.compared).toBe(0);
  });
});

describe('apiSource', () => {
  it('marks an outage as unavailable but a rejected token as an error', async () => {
    const reply = (status: number) =>
      vi.stubGlobal('fetch', async () => new Response('{}', { status }));
    const refs = [{ fileKey: 'FILE', nodeId: '1:1' }];
    reply(503);
    await expect(apiSource('t')(refs)).rejects.toBeInstanceOf(
      FigmaUnavailableError,
    );
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('fetch failed');
    });
    await expect(apiSource('t')(refs)).rejects.toBeInstanceOf(
      FigmaUnavailableError,
    );
    reply(403);
    const err = await apiSource('t')(refs).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(Error);
    expect(err).not.toBeInstanceOf(FigmaUnavailableError);
  });

  afterEach(() => vi.unstubAllGlobals());
  const refs = [
    { fileKey: 'FILE', nodeId: '1:1' },
    { fileKey: 'FILE', nodeId: '2:2' },
  ];

  it('reads every node of a file in one request', async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            nodes: {
              '1:1': { document: { children: [{ name: 'A=1' }] } },
              '2:2': null,
            },
          }),
        ),
    );
    vi.stubGlobal('fetch', fetchMock);
    const names = await apiSource('token')(refs);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain('ids=1%3A1%2C2%3A2');
    expect(names).toEqual(new Map([['1:1', ['A=1']]]));
  });

  it('explains a rate limit and how long to wait', async () => {
    vi.stubGlobal(
      'fetch',
      async () =>
        new Response('{"status":429}', {
          status: 429,
          headers: { 'retry-after': '7200' },
        }),
    );
    await expect(apiSource('token')(refs)).rejects.toThrow(
      /rate limit exceeded \(429\): retry after 7200s \(2h\)/,
    );
  });
});

describe('ignore entries', () => {
  const figma = new Map([['Open', ['false', 'true']]]);
  const mapped = new Map([['Open', ['true']]]);
  const entry = {
    component: 'Dropdown',
    property: 'Open',
    options: ['false'],
    reason: 'closed state',
  };
  const run = (ignores: (typeof entry)[], used = new Set<typeof entry>()) =>
    compareFigmaVariants(
      'Dropdown',
      'Dropdown.figma.ts',
      mapped,
      figma,
      ignores,
      used,
    );

  it('reports the option without an entry', () => {
    expect(run([])).toHaveLength(1);
  });
  it('silences the listed option and records the entry as used', () => {
    const used = new Set<typeof entry>();
    expect(run([entry], used)).toEqual([]);
    expect(used.has(entry)).toBe(true);
  });
  it('covers every option when none are listed', () => {
    const { options: _options, ...whole } = entry;
    void _options;
    expect(run([whole as typeof entry])).toEqual([]);
  });
  it('does not cover another component or another option', () => {
    expect(run([{ ...entry, component: 'Select' }])).toHaveLength(1);
    expect(run([{ ...entry, options: ['true'] }])).toHaveLength(1);
  });
  it('never hides a stale option', () => {
    const stale = new Map([['Open', ['true', 'gone']]]);
    const problems = compareFigmaVariants(
      'Dropdown',
      'Dropdown.figma.ts',
      stale,
      new Map([['Open', ['true']]]),
      [{ ...entry, options: ['gone'] }],
    );
    expect(problems.some((p) => p.severity !== 'warning')).toBe(true);
  });
});

describe('checkFigmaVariants ignores', () => {
  const template = {
    component: 'Tooltip',
    template: tooltipTemplate,
    figmaNode:
      'https://www.figma.com/design/bPRkRtSszcbWw9f9p9rXvA/Moodle-Design-System?node-id=11558-438',
  };
  const names = {
    '11558:438': [...fixture['11558:438'], 'Placement=Top, Variant=Warning'],
  };
  it('warns about an entry that silenced nothing', async () => {
    const r = await checkFigmaVariants(
      [template],
      fixtureSource(fixture),
      () => 'Tooltip.figma.ts',
      [{ component: 'Tooltip', property: 'Variant', reason: 'x' }],
    );
    expect(r.problems[0].message).toContain('silenced nothing');
    expect(r.ignored).toEqual([]);
  });
  it('lists the entries that did silence something', async () => {
    const entry = {
      component: 'Tooltip',
      property: 'Variant',
      options: ['Warning'],
      reason: 'x',
    };
    const r = await checkFigmaVariants(
      [template],
      fixtureSource(names),
      () => 'Tooltip.figma.ts',
      [entry],
    );
    expect(r.problems).toEqual([]);
    expect(r.ignored).toEqual([entry]);
  });
  it('does not call an entry stale when its component was not compared', async () => {
    const r = await checkFigmaVariants(
      [template],
      fixtureSource({}),
      () => 'Tooltip.figma.ts',
      [{ component: 'Tooltip', property: 'Variant', reason: 'x' }],
    );
    expect(r.problems).toEqual([]);
  });
});

describe('parseIgnores', () => {
  it('accepts a valid file', () => {
    expect(
      parseIgnores('[{"component":"A","property":"B","reason":" why "}]'),
    ).toEqual([
      { component: 'A', property: 'B', options: undefined, reason: 'why' },
    ]);
  });
  it('requires a reason', () => {
    expect(() => parseIgnores('[{"component":"A","property":"B"}]')).toThrow(
      /why/,
    );
  });
  it('rejects empty options and non-arrays', () => {
    expect(() =>
      parseIgnores(
        '[{"component":"A","property":"B","options":[],"reason":"r"}]',
      ),
    ).toThrow(/options/);
    expect(() => parseIgnores('{}')).toThrow(/array/);
  });
  it('loads the committed ignore file, with no duplicate entries', () => {
    // Which components are ignored is a design decision, so only the shape is
    // pinned: it parses (every entry has a reason) and nothing is listed twice.
    const entries = parseIgnores(
      readFileSync(resolve('scripts/drift/drift-ignore.json'), 'utf-8'),
    );
    const keys = entries.map(
      (e) => `${e.component}.${e.property}.${(e.options ?? ['*']).join(',')}`,
    );
    expect(entries.length).toBeGreaterThan(0);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
