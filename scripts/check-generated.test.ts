import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  checkComponentIndex,
  checkPairing,
  checkStale,
  checkVersionsAndIndexes,
  runChecks,
} from './check-generated';

let root: string;

function write(path: string, content = ''): void {
  const full = join(root, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
}

const page = (slug: string, version = '1.0.0'): string =>
  `---\ncomponent: ${slug}\nslug: ${slug}\nfolder: ${slug}\npackage: "@moodlehq/design-system@${version}"\n---\n`;

/** A consistent one-component repo; each test breaks one thing. */
function scaffold(): void {
  write('package.json', JSON.stringify({ version: '1.0.0' }));
  write('components/button/Button.figma.ts');
  write('components/button/Button.stories.tsx');
  write('components/_internal/x.ts');
  write('docs/guidance/components/button.md', page('button'));
  write('docs/guidance/components/button.rules.json', '{}');
  write('docs/guidance/index.md', '- [Button](components/button.md) · Ready\n');
  write(
    'llms.txt',
    '> Package: @moodlehq/design-system@1.0.0.\n- [Button](https://cdn.jsdelivr.net/npm/@moodlehq/design-system@1.0.0/dist/guidance/components/button.md)\n',
  );
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'check-generated-'));
  scaffold();
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('checkPairing', () => {
  it('passes a consistent repo and ignores _internal', () => {
    expect(checkPairing(root)).toEqual([]);
  });

  it('flags a component with no guidance page', () => {
    write('components/card/Card.figma.ts');
    write('components/card/Card.stories.tsx');
    const messages = checkPairing(root).map((p) => p.message);
    expect(messages).toEqual([
      expect.stringContaining('components/card has no guidance'),
    ]);
  });

  it('flags a guidance page with no component', () => {
    write('docs/guidance/components/modal.md', page('modal'));
    write('docs/guidance/components/modal.rules.json', '{}');
    expect(checkPairing(root).map((p) => p.message)).toEqual([
      expect.stringContaining('"modal", which is not a component folder'),
    ]);
  });

  it('flags a missing Code Connect file and a missing story', () => {
    rmSync(join(root, 'components/button/Button.figma.ts'));
    rmSync(join(root, 'components/button/Button.stories.tsx'));
    expect(
      checkPairing(root)
        .map((p) => p.check)
        .sort(),
    ).toEqual(['code-connect', 'stories']);
  });

  it('accepts a page for one part of a folder (Radio group in radio/)', () => {
    write('components/radio/Radio.figma.ts');
    write('components/radio/Radio.stories.tsx');
    write('docs/guidance/components/radio.md', page('radio'));
    write('docs/guidance/components/radio.rules.json', '{}');
    write('docs/guidance/components/radio-group.md', page('radio'));
    write('docs/guidance/components/radio-group.rules.json', '{}');
    expect(checkPairing(root)).toEqual([]);
  });
});

describe('checkVersionsAndIndexes', () => {
  it('passes a consistent repo', () => {
    expect(checkVersionsAndIndexes(root)).toEqual([]);
  });

  it('flags a page frontmatter version that differs from package.json', () => {
    write('docs/guidance/components/button.md', page('button', '0.9.0'));
    expect(checkVersionsAndIndexes(root)[0].message).toContain(
      'expected "@moodlehq/design-system@1.0.0"',
    );
  });

  it('flags a stale version in llms.txt', () => {
    write(
      'llms.txt',
      '> Package: @moodlehq/design-system@0.9.0.\n- [Button](x/dist/guidance/components/button.md)\n',
    );
    expect(
      checkVersionsAndIndexes(root).some((p) => p.check === 'version'),
    ).toBe(true);
  });

  it('ignores version lag on Release Please branches but still checks listings', () => {
    write('docs/guidance/components/button.md', page('button', '0.9.0'));
    write(
      'llms.txt',
      '> Package: @moodlehq/design-system@0.9.0.\n- [Button](x/dist/guidance/components/button.md)\n',
    );
    expect(checkVersionsAndIndexes(root, { skipVersion: true })).toEqual([]);
    write('docs/guidance/components/badge.md', page('badge', '0.9.0'));
    expect(
      checkVersionsAndIndexes(root, { skipVersion: true }).map((p) => p.check),
    ).toEqual(['llms', 'index']);
  });

  it('flags a page missing from llms.txt and from the index', () => {
    write('docs/guidance/components/badge.md', page('badge'));
    const checks = checkVersionsAndIndexes(root).map((p) => p.check);
    expect(checks).toEqual(['llms', 'index']);
  });
});

describe('checkComponentIndex', () => {
  const index = (paths: object): void =>
    write('dist/component-index.json', JSON.stringify({ components: [paths] }));

  it('requires a build', () => {
    expect(checkComponentIndex(root)[0].message).toContain('npm run build');
  });

  it('resolves guidance paths against docs/guidance and the rest against dist', () => {
    write('dist/components/button/index.js');
    write('dist/components/button/index.d.ts');
    index({
      guidancePath: 'dist/guidance/components/button.md',
      typesPath: 'dist/components/button/index.d.ts',
      implementationPath: 'dist/components/button/index.js',
    });
    expect(checkComponentIndex(root)).toEqual([]);
  });

  it('flags dead paths, including subcomponents', () => {
    index({
      guidancePath: 'dist/guidance/components/gone.md',
      typesPath: 'dist/components/button/index.d.ts',
      implementationPath: 'dist/components/button/index.js',
      subcomponents: [{ implementationPath: 'dist/components/button/Nope.js' }],
    });
    expect(checkComponentIndex(root)).toHaveLength(4);
  });
});

describe('committed repo', () => {
  // The unit job runs without building, and the CI "Check generated files" step
  // runs the same checks on the real repo after a build. Skip when dist/ is absent.
  it.skipIf(!existsSync(resolve('dist/component-index.json')))(
    'has no blocking problems',
    () => {
      expect(
        runChecks(resolve('.')).filter((p) => p.severity !== 'warning'),
      ).toEqual([]);
    },
  );
});

describe('checkStale', () => {
  /** Real Button source and page in the temp root, with one prop renamed in the page. */
  function staleButton(): void {
    cpSync(resolve('components/button'), join(root, 'components/button'), {
      recursive: true,
    });
    cpSync(resolve('tokens/css'), join(root, 'tokens/css'), {
      recursive: true,
    });
    const md = readFileSync(
      resolve('docs/guidance/components/button.md'),
      'utf-8',
    );
    write(
      'docs/guidance/components/button.md',
      md.replace('| `variant` |', '| `variantRenamed` |'),
    );
  }

  it('reports drifted props as a warning, not an error', () => {
    staleButton();
    const [problem] = checkStale(root);
    expect(problem.check).toBe('stale');
    expect(problem.severity).toBe('warning');
    expect(problem.message).toContain('Props (ButtonProps)');
  });

  it('reports a Built from change', () => {
    staleButton();
    const md = readFileSync(
      join(root, 'docs/guidance/components/button.md'),
      'utf-8',
    );
    write(
      'docs/guidance/components/button.md',
      md.replace('--mds-bg-interactive-primary-default', '--mds-removed-token'),
    );
    expect(checkStale(root)[0].message).toContain('Built from');
  });
});
