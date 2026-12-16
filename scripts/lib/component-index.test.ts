import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  collectSubcomponents,
  readBarrelExports,
  readGuidance,
  readJsDoc,
} from './component-index';

function tmp(): string {
  return mkdtempSync(join(tmpdir(), 'component-index-'));
}

function write(dir: string, file: string, content: string): string {
  const full = join(dir, file);
  mkdirSync(join(full, '..'), { recursive: true });
  writeFileSync(full, content);
  return full;
}

describe('readJsDoc', () => {
  it('joins the description lines and drops tags', () => {
    const dir = tmp();
    const file = write(
      dir,
      'Foo.tsx',
      `/**
 * First line.
 * Second line.
 * @param x ignored
 */
export const Foo = () => null;
`,
    );
    expect(readJsDoc(file, 'Foo')).toBe('First line. Second line.');
  });

  it('returns undefined when there is no JSDoc above the export', () => {
    const file = write(tmp(), 'Foo.tsx', 'export const Foo = () => null;\n');
    expect(readJsDoc(file, 'Foo')).toBeUndefined();
  });

  it('does not match a similarly prefixed name', () => {
    const file = write(
      tmp(),
      'Foo.tsx',
      '/** Doc. */\nexport const FooBar = () => null;\n',
    );
    expect(readJsDoc(file, 'Foo')).toBeUndefined();
  });
});

describe('readGuidance', () => {
  it('returns undefined without a guidance page', () => {
    expect(readGuidance(tmp(), 'button')).toBeUndefined();
  });

  it('reads the intro and rules, dropping empty lists', () => {
    const dir = tmp();
    write(dir, 'button.md', '# Button\n\nTriggers an action.\n\n## Use\n');
    write(
      dir,
      'button.rules.json',
      JSON.stringify({ useInstead: ['Link'], lookAlikes: [] }),
    );
    expect(readGuidance(dir, 'button')).toEqual({
      intro: 'Triggers an action.',
      useInstead: ['Link'],
      lookAlikes: undefined,
    });
  });

  it('works without a rules sidecar', () => {
    const dir = tmp();
    write(dir, 'card.md', '# Card\n\nGroups content.\n');
    expect(readGuidance(dir, 'card')).toEqual({
      intro: 'Groups content.',
      useInstead: undefined,
      lookAlikes: undefined,
    });
  });
});

describe('readBarrelExports', () => {
  it('reads an export list wrapped over several lines', () => {
    const dir = tmp();
    const barrel = write(
      dir,
      'index.ts',
      `export {
  Alpha,
  Beta,
  Gamma,
} from './Parts.js';
`,
    );
    expect(readBarrelExports(barrel).map((e) => e.name)).toEqual([
      'Alpha',
      'Beta',
      'Gamma',
    ]);
  });

  it('handles double quotes and aliases', () => {
    const barrel = write(
      tmp(),
      'index.ts',
      `export { Inner as Outer } from "./Inner.js";\n`,
    );
    expect(readBarrelExports(barrel)).toEqual([
      { name: 'Outer', localName: 'Inner', file: 'Inner' },
    ]);
  });

  it('skips type-only exports, non-components and non-relative modules', () => {
    const barrel = write(
      tmp(),
      'index.ts',
      `export type { FooProps } from './Foo.js';
export { type BarProps, Bar, useBar, SIZES } from './Bar.js';
export { Other } from 'elsewhere';
`,
    );
    expect(readBarrelExports(barrel).map((e) => e.name)).toEqual(['Bar']);
  });

  it('expands export * from a .tsx or .ts file, skipping constants', () => {
    const dir = tmp();
    write(
      dir,
      'Menu.tsx',
      `export const MenuItem = () => null;
export function MenuDivider() { return null; }
export const MENU_SIZES = [];
const Private = () => null;
`,
    );
    write(dir, 'helpers.ts', 'export const Helper = () => null;\n');
    const barrel = write(
      dir,
      'index.ts',
      `export * from './Menu.js';\nexport * from './helpers.js';\n`,
    );
    expect(readBarrelExports(barrel).map((e) => e.name)).toEqual([
      'MenuItem',
      'MenuDivider',
      'Helper',
    ]);
  });
});

describe('collectSubcomponents', () => {
  function setup(barrel: string) {
    const root = tmp();
    write(
      root,
      'thing/Thing.tsx',
      '/** Main. */\nexport const Thing = () => null;\n',
    );
    write(
      root,
      'thing/Parts.tsx',
      `/** The first part. */
export const PartOne = () => null;
/** The second part. */
export const PartTwo = () => null;
`,
    );
    write(root, 'thing/index.ts', barrel);
    return root;
  }

  it('excludes the main component and keeps wrapped exports', () => {
    const root = setup(`export { Thing } from './Thing.js';
export {
  PartOne,
  PartTwo,
} from './Parts.js';
`);
    expect(collectSubcomponents(root, 'thing', 'Thing')).toEqual([
      {
        name: 'PartOne',
        purpose: 'The first part.',
        exportName: 'PartOne',
        implementationPath: 'dist/components/thing/Parts.js',
      },
      {
        name: 'PartTwo',
        purpose: 'The second part.',
        exportName: 'PartTwo',
        implementationPath: 'dist/components/thing/Parts.js',
      },
    ]);
  });

  it('returns undefined when only the main component is exported', () => {
    const root = setup(`export { Thing } from './Thing.js';\n`);
    expect(collectSubcomponents(root, 'thing', 'Thing')).toBeUndefined();
  });

  it('throws when a subcomponent has no JSDoc description', () => {
    const root = setup(`export { Thing } from './Thing.js';\n`);
    write(root, 'thing/Bare.tsx', 'export const Bare = () => null;\n');
    write(
      root,
      'thing/index.ts',
      `export { Thing } from './Thing.js';\nexport { Bare } from './Bare.js';\n`,
    );
    expect(() => collectSubcomponents(root, 'thing', 'Thing')).toThrow(
      /No purpose for subcomponent "Bare"/,
    );
  });
});
