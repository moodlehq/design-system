/**
 * Checks that the committed generated files still agree with the code.
 *
 *   npm run build && npx tsx scripts/check-generated.ts
 *
 * Guidance is generated from ZeroHeight, so it cannot be regenerated here
 * without network access. Instead this checks what can be known offline: pages
 * and components pair up, versions match package.json, every path in the built
 * component-index.json exists, and the sections that come from code (Props,
 * Built from) still match what the code produces today.
 *
 * Stale code-derived sections are warnings, not failures: fixing one needs
 * ZEROHEIGHT_MCP_URL (`npm run build-guidance`), which fork PRs lack, and the
 * weekly ZeroHeight sync regenerates them anyway. Everything else fails.
 */

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { propsForPage } from './build-guidance';
import {
  builtFrom,
  readProps,
  readTokenNames,
  renderBuiltFrom,
  renderBuiltFromFrontmatter,
  renderProps,
} from './lib/guidance-extras';

const PACKAGE_NAME = '@moodlehq/design-system';

/** Folders under components/ that are not public components. */
const NON_COMPONENT_DIRS = new Set(['assets']);

export interface Problem {
  check: string;
  message: string;
  /** Warnings annotate the run but do not fail it. Defaults to an error. */
  severity?: 'error' | 'warning';
  /** Where to look at the thing that drifted: the Figma node or ZeroHeight page. */
  source?: string;
  /** Machine-readable fields for `--json`; the prose `message` stays for people. */
  /** What kind of drift, e.g. `figma-option-unmapped`. A stable name tools can switch on. */
  kind?: string;
  component?: string;
  prop?: string;
  /** The values involved: the options, story ids or token names the message names. */
  values?: string[];
  /** The repo file to change, when there is one. */
  file?: string;
}

/** Public component folders: same rule as build-guidance (`_` folders are private). */
export function componentSlugs(root: string): string[] {
  const dir = join(root, 'components');
  return readdirSync(dir)
    .filter((n) => statSync(join(dir, n)).isDirectory())
    .filter((n) => !n.startsWith('_') && !NON_COMPONENT_DIRS.has(n))
    .sort();
}

/**
 * Guidance pages by file name (without `.md`). A page can describe a part of
 * another folder (Radio group lives in radio/), so a page's folder comes from
 * its `folder:` frontmatter rather than its file name.
 */
function guidancePages(root: string): Map<string, string> {
  const dir = join(root, 'docs', 'guidance', 'components');
  const pages = new Map<string, string>();
  if (!existsSync(dir)) return pages;
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.md'))) {
    pages.set(
      file.replace(/\.md$/, ''),
      readFileSync(join(dir, file), 'utf-8'),
    );
  }
  return pages;
}

function frontmatter(md: string): Map<string, string> {
  const meta = new Map<string, string>();
  const block = md.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
  for (const line of block.split('\n')) {
    const m = line.match(/^(\w+): (.*)$/);
    if (m) meta.set(m[1], m[2].replace(/^"|"$/g, ''));
  }
  return meta;
}

/** Every public component has a guidance page, Code Connect file and story, and vice versa. */
export function checkPairing(root: string): Problem[] {
  const problems: Problem[] = [];
  const slugs = componentSlugs(root);
  const pages = guidancePages(root);
  const pageFolders = new Set(
    [...pages.values()].map((md) => frontmatter(md).get('folder')),
  );

  for (const slug of slugs) {
    const files = readdirSync(join(root, 'components', slug));
    if (!pageFolders.has(slug)) {
      problems.push({
        check: 'pairing',
        message: `components/${slug} has no guidance page in docs/guidance/components/. Run npm run build-guidance (the component needs a ZeroHeight page).`,
      });
    }
    if (!files.some((f) => f.endsWith('.figma.ts'))) {
      problems.push({
        check: 'code-connect',
        message: `components/${slug} has no *.figma.ts Code Connect file.`,
      });
    }
    if (!files.some((f) => f.endsWith('.stories.tsx'))) {
      problems.push({
        check: 'stories',
        message: `components/${slug} has no *.stories.tsx file.`,
      });
    }
  }
  for (const [name, md] of pages) {
    const folder = frontmatter(md).get('folder');
    if (!folder || !slugs.includes(folder)) {
      problems.push({
        check: 'pairing',
        message: `docs/guidance/components/${name}.md points at "${folder ?? ''}", which is not a component folder.`,
      });
    }
    const rules = join(
      root,
      'docs',
      'guidance',
      'components',
      `${name}.rules.json`,
    );
    if (!existsSync(rules)) {
      problems.push({
        check: 'pairing',
        message: `docs/guidance/components/${name}.rules.json is missing.`,
      });
    }
  }
  return problems;
}

/**
 * Page frontmatter and llms.txt carry the current package version; llms.txt and the index list every page.
 *
 * `skipVersion` is for Release Please branches: Release Please bumps package.json
 * but cannot rewrite the generated guidance, so the versions legitimately lag
 * until scripts/bump-guidance-version.ts runs on that branch.
 */
export function checkVersionsAndIndexes(
  root: string,
  { skipVersion = false }: { skipVersion?: boolean } = {},
): Problem[] {
  const problems: Problem[] = [];
  const version = (
    JSON.parse(readFileSync(join(root, 'package.json'), 'utf-8')) as {
      version: string;
    }
  ).version;
  const expected = `${PACKAGE_NAME}@${version}`;
  const pages = guidancePages(root);

  for (const [name, md] of pages) {
    const pkg = frontmatter(md).get('package');
    if (!skipVersion && pkg !== expected) {
      problems.push({
        check: 'version',
        message: `docs/guidance/components/${name}.md has package "${pkg}", expected "${expected}". Run npx tsx scripts/bump-guidance-version.ts.`,
      });
    }
  }

  const read = (path: string): string =>
    existsSync(join(root, path)) ? readFileSync(join(root, path), 'utf-8') : '';
  const llms = read('llms.txt');
  // Any versioned reference to the package in llms.txt must be the current one.
  const stale = [
    ...llms.matchAll(
      /@moodlehq\/design-system@(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)/g,
    ),
  ].find((m) => m[1] !== version);
  if (stale && !skipVersion) {
    problems.push({
      check: 'version',
      message: `llms.txt references ${PACKAGE_NAME}@${stale[1]}, expected ${version}.`,
    });
  }

  // Each generated listing must exist and mention every page.
  const listings = [
    {
      check: 'llms',
      file: 'llms.txt',
      text: llms,
      link: (n: string) => `/dist/guidance/components/${n}.md)`,
    },
    {
      check: 'index',
      file: 'docs/guidance/index.md',
      text: read('docs/guidance/index.md'),
      link: (n: string) => `(components/${n}.md)`,
    },
  ];
  for (const { check, file, text, link } of listings) {
    if (!text) {
      problems.push({ check, message: `${file} is missing.` });
      continue;
    }
    for (const name of pages.keys()) {
      if (!text.includes(link(name))) {
        problems.push({
          check,
          message: `${file} does not list components/${name}.md. Run npm run build-guidance.`,
        });
      }
    }
  }
  return problems;
}

/**
 * The Props and Built from sections come from code, not ZeroHeight. Re-derive
 * them and require the committed page to contain them verbatim, so a prop or
 * token change that was not followed by `npm run build-guidance` is reported.
 * Always a warning, for the reason given at the top of this file.
 */
export function checkStale(root: string): Problem[] {
  const problems: Problem[] = [];
  const componentsDir = join(root, 'components');
  const slugs = componentSlugs(root);
  const tokens = readTokenNames(join(root, 'tokens', 'css'));
  const pages = guidancePages(root);
  const allNames = [...pages.values()].flatMap((md) => {
    const component = frontmatter(md).get('component');
    return component ? [component] : [];
  });

  for (const [name, md] of pages) {
    const folder = frontmatter(md).get('folder');
    if (!folder || !slugs.includes(folder)) continue; // reported by checkPairing

    const stale: string[] = [];
    const built = builtFrom(folder, componentsDir, slugs, tokens);
    const section = renderBuiltFrom(built).trim();
    const builtCurrent =
      renderBuiltFromFrontmatter(built).every((line) =>
        md.includes(`${line}\n`),
      ) &&
      (!section || md.includes(section));
    if (!builtCurrent) stale.push('Built from');

    // A page for one part of a folder shows only that part's props, and drops
    // keys the part omits from a shared base. Scope the props the way
    // build-guidance does, then compare each block individually.
    const component = frontmatter(md).get('component') ?? name;
    const scoped = propsForPage(
      component,
      folder,
      allNames,
      readProps(folder, componentsDir),
    );
    for (const doc of scoped) {
      if (!md.includes(`### ${doc.name}\n`)) continue; // another page owns this interface
      const rendered = renderProps([doc]);
      const block = rendered.slice(rendered.indexOf('### ')).trim();
      if (!md.includes(block)) stale.push(`Props (${doc.name})`);
    }
    if (stale.length) {
      problems.push({
        check: 'stale',
        severity: 'warning',
        message: `docs/guidance/components/${name}.md is stale: ${stale.join(', ')} no longer match the code. Run npm run build-guidance and commit the result.`,
      });
    }
  }
  return problems;
}

interface IndexItem {
  guidancePath?: string;
  typesPath: string;
  implementationPath: string;
  cssPath?: string;
  subcomponents?: { guidancePath?: string; implementationPath: string }[];
}

/**
 * Every path in dist/component-index.json resolves. Guidance paths point at
 * dist/guidance, which is a copy of docs/guidance, so they are checked against
 * the committed source; the rest are checked against the real build output.
 */
export function checkComponentIndex(root: string): Problem[] {
  const file = join(root, 'dist', 'component-index.json');
  if (!existsSync(file)) {
    return [
      {
        check: 'component-index',
        message:
          'dist/component-index.json not found. Run npm run build first.',
      },
    ];
  }
  const index = JSON.parse(readFileSync(file, 'utf-8')) as {
    components: IndexItem[];
  };
  const resolvePath = (p: string): string =>
    p.startsWith('dist/guidance/')
      ? join(root, 'docs', 'guidance', p.slice('dist/guidance/'.length))
      : join(root, p);
  return index.components
    .flatMap((c) => [
      c.guidancePath,
      c.typesPath,
      c.implementationPath,
      c.cssPath,
      ...(c.subcomponents ?? []).flatMap((s) => [
        s.guidancePath,
        s.implementationPath,
      ]),
    ])
    .filter((p): p is string => !!p && !existsSync(resolvePath(p)))
    .map((p) => ({
      check: 'component-index',
      message: `component-index.json points at "${p}", which does not exist.`,
    }));
}

export function runChecks(
  root: string,
  options: { skipVersion?: boolean } = {},
): Problem[] {
  return [
    ...checkPairing(root),
    ...checkVersionsAndIndexes(root, options),
    ...checkStale(root),
    ...checkComponentIndex(root),
  ];
}

function main(): void {
  // Release Please branches are named release-please--branches--<base>--...
  const skipVersion = (process.env.GITHUB_HEAD_REF ?? '').startsWith(
    'release-please--',
  );
  const problems = runChecks(resolve('.'), { skipVersion });
  for (const p of problems) {
    // GitHub Actions turns this syntax into an annotation on the run.
    console.error(
      `::${p.severity === 'warning' ? 'warning' : 'error'} title=${p.check}::${p.message}`,
    );
  }
  const errors = problems.filter((p) => p.severity !== 'warning');
  if (errors.length) {
    console.error(`\n${errors.length} problem(s) found.`);
    process.exit(1);
  }
  console.log(
    problems.length
      ? `No blocking problems (${problems.length} warning(s)).`
      : 'Generated files are consistent with the code.',
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  main();
}
