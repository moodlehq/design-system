import { describe, expect, it } from 'vitest';

import {
  collectComponentPages,
  compactTables,
  deriveForAgents,
  guidanceWarnings,
  packageSlugFor,
  propsForPage,
  renderComponent,
  slugFor,
  splitSections,
  type Rendered,
} from './build-guidance';
import { pascalCase } from './lib/component-exports';
import {
  formatPage,
  parsePage,
  stripExpiringImages,
} from './lib/zeroheight-format';

const SWITCH = `---
title: Switch
url: https://design.moodle.com/p/switch
status: Ready
introduction: A binary input.
---

# Design
## Anatomy

![](zeroheight://image/1/abc)

# Usage
## When to use

* When a setting can be turned on or off.

<callout background="4">

### ❌ When not to use

* Don't use a Switch when the selection is submitted in a form. Use a Checkbox instead.
* Don't use a Switch for exclusive choices. Use a Radio button instead.

</callout>

* Always provide a label that describes the setting.
`;

describe('zeroheight-format', () => {
  it('strips zeroheight:// and https://zeroheight image references', () => {
    const out = stripExpiringImages(
      '![a](zeroheight://image/1/x) ![](https://zeroheight.s3/x.png) ![k](https://example.com/k.png)',
    );
    expect(out).not.toContain('image');
    expect(out).not.toContain('zeroheight');
    expect(out).toContain('https://example.com/k.png');
  });

  it('parses front matter and body', () => {
    const { meta, body } = parsePage(SWITCH);
    expect(meta.get('title')).toBe('Switch');
    expect(meta.get('status')).toBe('Ready');
    expect(body.startsWith('# Design')).toBe(true);
  });

  it('writes a title heading and demotes page headings, skipping code fences', () => {
    const out = formatPage(
      '---\ntitle: T\n---\n\n# A\n```\n# keep\n```\n',
      'F',
    );
    expect(out.startsWith('# T')).toBe(true);
    expect(out).toContain('## A');
    expect(out).toContain('\n# keep\n');
  });

  it('adds the package slug to the metadata line when given', () => {
    const out = formatPage(
      '---\ntitle: T\nstatus: Ready\n---\n\n# A\n',
      'F',
      'switch',
    );
    expect(out).toContain('Package slug: switch · Status: Ready');
  });

  it('returns empty for a page with no body', () => {
    expect(formatPage('---\ntitle: T\n---\n', 'F')).toBe('');
  });
});

describe('collectComponentPages', () => {
  const tree = {
    'Get started': { Intro: { id: 1, url: 'https://design.moodle.com/a' } },
    Components: {
      'Forms and input': {
        Switch: { id: 2, url: 'https://design.moodle.com/b' },
        Draft: { id: 3, url: 'https://draft.zeroheight.com/c' },
        Input: {
          categoryId: 9,
          Input: { id: 4, url: 'https://design.moodle.com/d' },
        },
      },
    },
  };

  it('returns only public pages under Components, including nested ones', () => {
    expect(collectComponentPages(tree).map((p) => p.name)).toEqual([
      'Switch',
      'Input',
    ]);
  });
});

describe('slugFor', () => {
  it.each([
    ['Switch', 'switch'],
    ['Nav pill', 'nav-pill'],
    ['Text area', 'textarea'],
    ['Radio button', 'radio'],
    ['Activity icons', 'activity-icon'],
  ])('%s -> %s', (name, slug) => {
    expect(slugFor(name)).toBe(slug);
  });
});

describe('deriveForAgents', () => {
  const usage = splitSections(parsePage(SWITCH).body).get('Usage') ?? '';
  const f = deriveForAgents('Switch', usage, [
    'Switch',
    'Checkbox',
    'Radio button',
  ]);

  it('derives must / must not from bullets', () => {
    expect(f.must).toEqual([
      'Always provide a label that describes the setting.',
    ]);
    expect(f.mustNot).toHaveLength(2);
  });

  it('derives use-instead and look-alikes, excluding itself', () => {
    expect(f.useInstead).toEqual(['Checkbox', 'Radio button']);
    expect(f.lookAlikes).toEqual(['Checkbox', 'Radio button']);
  });
});

describe('deriveForAgents use-instead', () => {
  it('takes the alternative after the last "use", not the whole clause', () => {
    const f = deriveForAgents(
      'Alert',
      "* Don't use for brief confirmations that don't need to stay on the page — use toast instead.\n* Don't use for blocking messages — use a Modal/Dialog instead.",
      ['Alert'],
    );
    expect(f.useInstead).toEqual(['toast', 'Modal/Dialog']);
  });
});

describe('renderComponent', () => {
  const page = { id: 2, name: 'Switch', url: 'https://design.moodle.com/b' };
  const md = renderComponent(page, SWITCH, '9.9.9', [
    'Switch',
    'Checkbox',
  ]).markdown;

  it('writes frontmatter with version, status and import path', () => {
    expect(md).toContain('package: "@moodlehq/design-system@9.9.9"');
    expect(md).toContain('status: Ready');
    expect(md).toContain('import: @moodlehq/design-system/components/switch');
  });

  it('puts Look-alikes before Usage, and Usage before Design; no For agents block', () => {
    expect(md).not.toContain('## For agents');
    const order = ['## Look-alikes', '## Usage', '## Design'].map((h) =>
      md.indexOf(h),
    );
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('removes callout markup and zeroheight placeholders', () => {
    expect(md).not.toContain('<callout');
    expect(md).not.toContain('zeroheight://');
  });

  it('pins unpkg type links to the package version', () => {
    const out = renderComponent(
      page,
      SWITCH.replace(
        'Always provide',
        'Types: https://unpkg.com/@moodlehq/design-system/dist/components/switch/Switch.d.ts. Always provide',
      ),
      '9.9.9',
      ['Switch'],
    ).markdown;
    expect(out).toContain(
      'https://unpkg.com/@moodlehq/design-system@9.9.9/dist/components/switch/Switch.d.ts',
    );
    expect(out).not.toContain('design-system/dist');
  });

  it('marks the page as generated, straight after the frontmatter', () => {
    expect(md).toMatch(/\n---\n\n<!-- Generated from ZeroHeight .*Do not edit/);
  });
});

describe('packageSlugFor', () => {
  it('maps pages to the package directory they ship in', () => {
    expect(packageSlugFor('Switch')).toBe('switch');
    expect(packageSlugFor('Password')).toBe('input');
    expect(packageSlugFor('Toast')).toBeUndefined();
  });

  // RadioGroup has no folder of its own: it is exported from components/radio/.
  it('maps a page with no folder to the folder that exports it', () => {
    expect(packageSlugFor('Radio group')).toBe('radio');
    expect(packageSlugFor('Dropdown')).toBe('dropdown');
  });

  it('does not ship a page just because its name resembles an export', () => {
    expect(packageSlugFor('Radio groups of everything')).toBeUndefined();
  });
});

describe('page-to-export matching', () => {
  // Pages named for part of a folder's component, matched without any hand-kept map.
  it('maps Password and Search pages to the input folder', () => {
    expect(packageSlugFor('Password')).toBe('input');
    expect(packageSlugFor('Search')).toBe('input');
  });

  it('gives a page only its own props, and the main page the rest', () => {
    const props = ['Radio', 'RadioGroup'].map((n) => ({
      name: `${n}Props`,
      props: [],
    }));
    const names = ['Radio button', 'Radio group'];
    expect(
      propsForPage('Radio group', 'radio', names, props).map((p) => p.name),
    ).toEqual(['RadioGroupProps']);
    expect(
      propsForPage('Radio button', 'radio', names, props).map((p) => p.name),
    ).toEqual(['RadioProps']);
  });

  it('keeps a shared base interface on a part page', () => {
    const props = ['BaseInput', 'Input', 'PasswordInput', 'SearchInput'].map(
      (n) => ({ name: `${n}Props`, props: [] }),
    );
    expect(
      propsForPage('Password', 'input', ['Input', 'Password'], props).map(
        (p) => p.name,
      ),
    ).toEqual(['BaseInputProps', 'PasswordInputProps']);
  });

  it('drops keys a part omits from the shared base table', () => {
    const prop = (name: string) => ({
      name,
      type: 'string',
      optional: true,
      description: '',
    });
    const props: PropsDoc[] = [
      {
        name: 'BaseInputProps',
        props: [prop('label'), prop('startIcon'), prop('trailingAction')],
      },
      {
        name: 'PasswordInputProps',
        props: [],
        extends: [
          { name: 'BaseInputProps', omit: ['startIcon', 'trailingAction'] },
        ],
      },
      { name: 'InputProps', props: [] },
    ];
    const [base] = propsForPage(
      'Password',
      'input',
      ['Input', 'Password'],
      props,
    );
    expect(base.props.map((p) => p.name)).toEqual(['label']);
    // The main Input page still accepts them, so its base table is untouched.
    const [mainBase] = propsForPage(
      'Input',
      'input',
      ['Input', 'Password'],
      props,
    );
    expect(mainBase.props).toHaveLength(3);
  });

  it('keeps every props interface when no part has its own page', () => {
    const props = ['Dropdown', 'DropdownItemAction'].map((n) => ({
      name: `${n}Props`,
      props: [],
    }));
    expect(propsForPage('Dropdown', 'dropdown', ['Dropdown'], props)).toEqual(
      props,
    );
  });
});

describe('pascalCase', () => {
  it('turns a page name into the export name it would have', () => {
    expect(pascalCase('Radio group')).toBe('RadioGroup');
    expect(pascalCase('  progress-bar ')).toBe('ProgressBar');
  });
});

describe('guidanceWarnings', () => {
  const page = (
    name: string,
    status: string,
    lookAlikes: string[] = [],
  ): Rendered => ({
    name,
    slug: name.toLowerCase(),
    status,
    url: '',
    intro: '',
    markdown: '',
    rules: { must: [], mustNot: [], useInstead: [], lookAlikes },
  });

  it('flags an exported component whose page is not Ready', () => {
    expect(guidanceWarnings([page('Select', 'In progress')], [])).toEqual([
      'Select is exported but its ZeroHeight status is "In progress".',
    ]);
  });

  it('flags a reference to a documented component with no guidance page', () => {
    expect(
      guidanceWarnings(
        [page('Alert', 'Ready', ['Modal'])],
        [page('Modal', 'In progress')],
      ),
    ).toEqual([
      'Alert points to Modal, which has no guidance page in this package.',
    ]);
  });

  it('flags a Ready page that no component in the package matches', () => {
    expect(guidanceWarnings([], [page('Date picker', 'Ready')])).toEqual([
      'Date picker is Ready in ZeroHeight but no matching component or export was found in the package.',
    ]);
  });

  it('stays quiet when everything lines up', () => {
    expect(guidanceWarnings([page('Alert', 'Ready')], [])).toEqual([]);
  });
});

describe('look-alikes', () => {
  it("does not match the component's own name as a look-alike", () => {
    const f = deriveForAgents(
      'Radio button',
      '* **Use a Checkbox instead** when users can pick several.\n* Do not mix radio buttons here.',
      ['Radio button', 'Button', 'Checkbox', 'Choicebox'],
    );
    expect(f.lookAlikes).toEqual(['Checkbox', 'Choicebox']);
  });
});

describe('compactTables', () => {
  it('collapses padding and separator runs', () => {
    expect(
      compactTables(
        '| Rule  | Image |\n| :---- | ----------- |\n| Do    |       |',
      ),
    ).toBe('| Rule | Image |\n| :--- | --- |\n| Do | |');
  });
});
