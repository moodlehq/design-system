import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  checkFigmaVsCode,
  compareZeroHeightPage,
  compareZeroHeightReferences,
  type ZeroHeightPageInput,
} from './check-drift';
import type { ParsedTemplate } from './code-connect-props';

let root: string;

function write(path: string, content: string): void {
  const full = join(root, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
}

/** A Widget whose `size` is sm | md | lg (default md) and whose `tone` is a free string. */
function scaffold(): void {
  write(
    'components/widget/Widget.tsx',
    `export interface WidgetProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: string;
}
export const Widget = ({ size = 'md', tone }: WidgetProps) => null;
`,
  );
}

const template = (enumBody: string, prop = 'size'): ParsedTemplate => ({
  component: 'Widget',
  _codeConnectFilePath: join(root, 'components/widget/Widget.figma.ts'),
  template: `const figma = require('figma');
const v = figma.selectedInstance.getEnum('Size', { ${enumBody} });
const template = { example: figma.code\`<Widget\${figma.helpers.react.renderProp('${prop}', v)}/>\` };`,
});

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'check-drift-'));
  scaffold();
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('checkFigmaVsCode', () => {
  it('passes when Figma offers every value and the default is omitted', () => {
    // md is the code default, so a template that leaves it off still covers it.
    expect(checkFigmaVsCode([template("sm: 'sm', lg: 'lg'")], root)).toEqual(
      [],
    );
  });

  it('errors when Figma sends a value the component rejects', () => {
    const problems = checkFigmaVsCode(
      [template("sm: 'sm', md: 'md', lg: 'lg', xl: 'xl'")],
      root,
    );
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatchObject({ check: 'drift-figma-code' });
    expect(problems[0].severity).toBeUndefined();
    expect(problems[0].message).toContain('Widget.size');
    expect(problems[0].message).toContain('"xl"');
  });

  it('warns, without failing, when code accepts a value Figma never sends', () => {
    const problems = checkFigmaVsCode([template("sm: 'sm', md: 'md'")], root);
    expect(problems).toHaveLength(1);
    expect(problems[0].severity).toBe('warning');
    expect(problems[0].message).toContain('"lg"');
  });

  it('merges several templates of one component before comparing', () => {
    const problems = checkFigmaVsCode(
      [template("sm: 'sm', md: 'md'"), template("lg: 'lg'")],
      root,
    );
    expect(problems).toEqual([]);
  });

  it('ignores props that are not a fixed list in code', () => {
    expect(checkFigmaVsCode([template("a: 'anything'", 'tone')], root)).toEqual(
      [],
    );
  });

  it('skips a template whose component folder does not exist', () => {
    const t = template("zz: 'zz'");
    t._codeConnectFilePath = join(root, 'components/gone/Gone.figma.ts');
    expect(checkFigmaVsCode([t], root)).toEqual([]);
  });
});

describe('compareZeroHeightPage', () => {
  const code = new Map([
    ['size', { values: ['sm', 'md', 'lg'], default: 'md' }],
    ['variant', { values: ['primary', 'ghost'], default: 'primary' }],
  ]);
  const page = (size: string, def = 'md'): ZeroHeightPageInput => ({
    name: 'Widget',
    markdown: `---\ntitle: Widget\n---\n\n## Variants\n### Variant\nIf you leave it out, you get \`primary\`.\n**Primary** and **Ghost**.\n### Size\nIf you leave it out, you get \`${def}\`.\n${size}\n`,
  });

  it('passes when the page, code and Figma agree', () => {
    expect(
      compareZeroHeightPage(
        page('**Large (`lg`)** **Medium (`md`)** **Small (`sm`)**'),
        code,
      ),
    ).toEqual([]);
  });

  it('errors when the page lists a value the component rejects', () => {
    const problems = compareZeroHeightPage(page('`sm` `md` `lg` `xl`'), code);
    const errors = problems.filter((p) => p.severity !== 'warning');
    expect(errors).toHaveLength(1);
    expect(errors[0].check).toBe('drift-zeroheight-code');
    expect(errors[0].message).toContain('Widget.size');
    expect(errors[0].message).toContain('"xl"');
  });

  it('errors when the page default differs from the code default', () => {
    const problems = compareZeroHeightPage(page('`sm` `md` `lg`', 'lg'), code);
    expect(problems).toHaveLength(1);
    expect(problems[0].message).toContain('default is "lg"');
    expect(problems[0].message).toContain('defaults to "md"');
  });

  it('warns, without failing, when the page does not mention a code value', () => {
    const problems = compareZeroHeightPage(page('`sm` `md`'), code);
    expect(problems).toHaveLength(1);
    expect(problems[0].severity).toBe('warning');
    expect(problems[0].message).toContain('"lg"');
  });

  it('ignores props the page does not document by name', () => {
    const noSizeSection: ZeroHeightPageInput = {
      name: 'Widget',
      markdown:
        '---\ntitle: Widget\n---\n\n## Variants\n### Variant\n**Primary**\n',
    };
    const problems = compareZeroHeightPage(noSizeSection, code);
    expect(problems.every((p) => !p.message.includes('.size'))).toBe(true);
  });
});

describe('compareZeroHeightReferences', () => {
  const known = {
    storyIds: new Set(['components-radio-radio--default']),
    tokens: new Set(['--mds-spacing-xs']),
  };
  const page = (markdown: string) => ({ name: 'Radio button', markdown });

  it('passes when every linked story and named token exists', () => {
    expect(
      compareZeroHeightReferences(
        page(
          '[S](https://moodlehq.github.io/design-system/iframe.html?id=components-radio-radio--default) uses --mds-spacing-xs',
        ),
        known,
      ),
    ).toEqual([]);
  });

  it('errors on a story link whose id no stories file defines', () => {
    const problems = compareZeroHeightReferences(
      page(
        '[S](https://moodlehq.github.io/design-system/iframe.html?id=components-radio--default)',
      ),
      known,
    );
    expect(problems).toHaveLength(1);
    expect(problems[0].check).toBe('drift-zeroheight-storybook');
    expect(problems[0].severity).toBeUndefined();
    expect(problems[0].message).toContain('components-radio--default');
  });

  it('errors on a token the repo does not have', () => {
    const problems = compareZeroHeightReferences(
      page('Use --mds-spacing-xs and --mds-spacing-huge.'),
      known,
    );
    expect(problems).toHaveLength(1);
    expect(problems[0].check).toBe('drift-zeroheight-token');
    expect(problems[0].message).toContain('--mds-spacing-huge');
  });
});
