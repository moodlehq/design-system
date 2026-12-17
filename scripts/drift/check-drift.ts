/**
 * Drift check (MDS-731): compares what Figma, code and ZeroHeight say about a
 * component's variants and sizes.
 *
 *   npm run --silent code-connect-parse > code-connect/parse.json
 *   npx tsx scripts/drift/check-drift.ts code-connect/parse.json
 *
 * Figma vs code needs no credentials, so it also runs on fork PRs. Add
 * `--zeroheight` to also compare each component's ZeroHeight page with code. That reads the live styleguide, so it needs ZeroHeight credentials
 * (ZEROHEIGHT_CLIENT_ID and ZEROHEIGHT_ACCESS_TOKEN). Without them it prints a
 * notice and skips, which is what happens on fork PRs. `--components Button,Tooltip`
 * limits it to those pages, which keeps the number of API calls small. It also
 * checks that each page's Storybook links and `--mds-*` token names exist.
 *
 * `--storybook <url>` reads a Storybook's `index.json` (the hosted site, or
 * `http://localhost:6006`) and checks it serves the same stories as the repo,
 * that every component has tagged stories, and (with `--zeroheight`) that the
 * story links on each page resolve there.
 *
 * `--figma` also compares each template with the variants its Figma component
 * set really has, which catches a variant added or renamed in Figma that the
 * template never learned about. It reads Figma's REST API with a read-only
 * `FIGMA_ACCESS_TOKEN` and skips with a notice when that is not set.
 * `--figma-fixtures <file.json>` reads saved variant names instead, for tests.
 *
 * `--json [path]` also writes the findings as JSON (default
 * `scratch/drift-report.json`) with the same data as fields: kind, component,
 * prop, values, file, source. See lib/drift-json.ts.
 *
 * Locally the findings go to a markdown report, `scratch/drift-report.md`
 * (`--report <path>` picks another file, `--no-report` skips it), and the
 * terminal gets only a summary. In GitHub Actions the findings are printed as
 * `::error` / `::warning` annotations instead, which show on the PR.
 *
 * Figma is read from the `code-connect-parse` artifact rather than parsed a
 * second time. Code is read from the prop types, where a string-literal union
 * is the list of allowed values. ZeroHeight is read from each page's Variants
 * section (see lib/zeroheight-fields.ts).
 */

import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import {
  collectComponentPages,
  packageSlugFor,
  propsForPage,
} from '../build-guidance';
import { componentSlugs, type Problem } from '../check-generated';
import {
  readProps,
  readTokenNames,
  type PropDoc,
} from '../lib/guidance-extras';
import {
  STYLEGUIDE_ID,
  connect,
  credentialsFromEnv,
  pageReader,
} from '../lib/zeroheight-client';
import {
  readFigmaProps,
  type FigmaProps,
  type ParsedTemplate,
} from './code-connect-props';
import { renderJson } from './drift-json';
import { finding } from './drift-kinds';
import { renderReport, type Section } from './drift-report';
import {
  FigmaUnavailableError,
  apiSource,
  checkFigmaVariants,
  fixtureSource,
  parseIgnores,
  type IgnoreEntry,
} from './figma-variants';
import {
  compareStorybook,
  compareZeroHeightLinks,
  fetchStorybook,
  type Storybook,
} from './storybook';
import { readStoryIds } from './storybook-ids';
import { readZeroHeightPage } from './zeroheight-fields';
import { readStoryRefs, readTokenRefs } from './zeroheight-references';

interface CodeProp {
  values: string[];
  /** The default with its quotes removed, when the source gives a string one. */
  default?: string;
}

/** Props worth comparing are the ones whose values are a fixed list in code. */
function codeValues(
  slug: string,
  component: string,
  componentsDir: string,
): Map<string, CodeProp> {
  const docs = readProps(slug, componentsDir);
  // Prefer the component's own interface so a shared base cannot shadow it.
  docs.sort(
    (a, b) =>
      Number(b.name === `${component}Props`) -
      Number(a.name === `${component}Props`),
  );
  const out = new Map<string, CodeProp>();
  for (const doc of docs) {
    for (const p of doc.props as PropDoc[]) {
      if (p.values && !out.has(p.name)) {
        out.set(p.name, {
          values: p.values,
          default: p.default?.match(/^['"](.*)['"]$/)?.[1],
        });
      }
    }
  }
  return out;
}

interface MergedTemplate {
  slug: string;
  file: string;
  figma: FigmaProps;
  /** The first template's Figma node; a component's sets share one Figma file. */
  figmaNode?: string;
}

/**
 * A component can have several templates (one per Figma variant set), so merge
 * them by component: a value is offered if any template offers it.
 */
function mergeTemplates(
  templates: ParsedTemplate[],
): Map<string, MergedTemplate> {
  const merged = new Map<string, MergedTemplate>();
  for (const t of templates) {
    const file = t._codeConnectFilePath;
    if (!file) continue;
    const entry = merged.get(t.component) ?? {
      slug: basename(dirname(file)),
      file,
      figma: new Map<string, string[]>(),
      figmaNode: t.figmaNode,
    };
    for (const [prop, values] of readFigmaProps(t.template)) {
      entry.figma.set(
        prop,
        [...new Set([...(entry.figma.get(prop) ?? []), ...values])].sort(),
      );
    }
    merged.set(t.component, entry);
  }
  return merged;
}

/**
 * Figma values that code rejects are errors: the Code Connect snippet would
 * generate code that does not type-check. Code values that Figma never offers
 * are warnings, because the component may legitimately do more than the design
 * file shows.
 */
export function checkFigmaVsCode(
  templates: ParsedTemplate[],
  root: string,
): Problem[] {
  const componentsDir = join(root, 'components');
  const merged = mergeTemplates(templates);

  const problems: Problem[] = [];
  for (const [component, { slug, file, figma, figmaNode }] of merged) {
    if (!existsSync(join(componentsDir, slug))) continue;
    const code = codeValues(slug, component, componentsDir);
    const where = `components/${slug}/${basename(file)}`;
    for (const [prop, figmaValues] of figma) {
      const codeProp = code.get(prop);
      // Free text, booleans and props with no fixed list cannot drift.
      if (!codeProp) continue;
      const allowed = codeProp.values;
      // '' is how a template says "leave the prop off".
      const sent = figmaValues.filter((v) => v !== '');
      const rejected = sent.filter((v) => !allowed.includes(v));
      // Leaving a prop off (Radio group writes only `horizontal`) sends the
      // code default, so the default is covered whenever the template omits it.
      const unused = allowed.filter(
        (v) => !sent.includes(v) && v !== codeProp.default,
      );
      if (rejected.length) {
        problems.push(
          finding('template-sends-rejected-value', {
            source: figmaNode,
            component,
            prop,
            values: rejected,
            file: where,
            message: `${component}.${prop}: ${where} sends ${rejected.map((v) => `"${v}"`).join(', ')}, which the component does not accept (${allowed.join(', ')}). Fix the template or the prop type.`,
          }),
        );
      }
      if (unused.length) {
        problems.push(
          finding('code-value-unmapped', {
            severity: 'warning',
            source: figmaNode,
            component,
            prop,
            values: unused,
            file: where,
            message: `${component}.${prop}: the component accepts ${unused.map((v) => `"${v}"`).join(', ')}, which ${where} never sends. Add it to the Figma mapping or confirm the design has no such option.`,
          }),
        );
      }
    }
  }
  return problems;
}

export interface ZeroHeightPageInput {
  name: string;
  url?: string;
  markdown: string;
}

const quote = (vs: string[]): string => vs.map((v) => `"${v}"`).join(', ');

/**
 * One page against code, for the props the page documents under a
 * subsection named after them ("### Size" for `size`).
 *
 * - A value the page lists that code rejects is an error: the docs would tell
 *   people to pass something that does not work.
 * - A different default is an error for the same reason.
 * - A value code accepts that the page never mentions is a warning: new values
 *   land in code before the docs team has written them up.
 *
 * Figma is not compared with the page directly. Figma values must be accepted
 * by code (checkFigmaVsCode) and the page must cover everything code accepts,
 * so any Figma value the page lacks is already reported by one of those two.
 */
export function compareZeroHeightPage(
  page: ZeroHeightPageInput,
  code: Map<string, CodeProp>,
): Problem[] {
  const zh = readZeroHeightPage(page.markdown);
  const where = `the zeroheight ${page.name} page`;
  const problems: Problem[] = [];

  for (const [prop, docs] of zh.props) {
    const codeProp = code.get(prop);
    // Only props that are a fixed list in code, and that the page documents by name.
    if (!codeProp) continue;
    const label = `${page.name}.${prop}`;

    const stale = docs.values.filter((v) => !codeProp.values.includes(v));
    if (stale.length) {
      problems.push(
        finding('page-lists-rejected-value', {
          source: page.url,
          component: page.name,
          prop,
          values: stale,
          message: `${label}: ${where} lists ${quote(stale)}, which the component does not accept (${codeProp.values.join(', ')}). Update the page.`,
        }),
      );
    }
    if (docs.default && codeProp.default && docs.default !== codeProp.default) {
      problems.push(
        finding('page-wrong-default', {
          source: page.url,
          component: page.name,
          prop,
          values: [codeProp.default],
          message: `${label}: ${where} says the default is "${docs.default}", but the component defaults to "${codeProp.default}".`,
        }),
      );
    }
    const undocumented = codeProp.values.filter((v) => !zh.mentions(v));
    if (undocumented.length) {
      problems.push(
        finding('page-value-undocumented', {
          source: page.url,
          severity: 'warning',
          component: page.name,
          prop,
          values: undocumented,
          message: `${label}: the component accepts ${quote(undocumented)}, which ${where} does not mention under Variants. Add it to the page.`,
        }),
      );
    }
  }
  return problems;
}

/** Custom properties a component declares for itself, which are documented but not in tokens/css. */
function readComponentVars(componentsDir: string): Set<string> {
  const out = new Set<string>();
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (name.endsWith('.css')) {
        for (const m of readFileSync(full, 'utf-8').matchAll(
          /(--mds-[\w-]+)\s*:/g,
        )) {
          out.add(m[1]);
        }
      }
    }
  };
  walk(componentsDir);
  return out;
}

/**
 * Links and token names on a page against the repo. Unlike variants these are
 * plain facts: a story id either exists or the link is dead, and a custom
 * property either exists or the page tells people to use something that does
 * not, so both are errors.
 */
export function compareZeroHeightReferences(
  page: ZeroHeightPageInput,
  known: { storyIds: Set<string>; tokens: Set<string> },
): Problem[] {
  const where = `the zeroheight ${page.name} page`;
  const problems: Problem[] = [];
  for (const id of readStoryRefs(page.markdown)) {
    if (!known.storyIds.has(id)) {
      problems.push(
        finding('page-story-link-dead', {
          source: page.url,
          component: page.name,
          values: [id],
          message: `${page.name}: ${where} links to the Storybook story "${id}", which no stories file defines. Update the link, or restore the story.`,
        }),
      );
    }
  }
  for (const token of readTokenRefs(page.markdown)) {
    if (!known.tokens.has(token)) {
      problems.push(
        finding('page-token-unknown', {
          source: page.url,
          component: page.name,
          values: [token],
          message: `${page.name}: ${where} names ${token}, which is not a token or a component custom property in the repo. Update the page, or ask for the token at https://design.moodle.com/.`,
        }),
      );
    }
  }
  return problems;
}

/**
 * Pairs each ZeroHeight page with its component folder, then compares it with
 * the component's props. Pages with no component in the package (the
 * styleguide documents more than ships) are skipped. Uses the same page-to-folder
 * pairing and per-page props scoping as build-guidance, which resolve paths
 * from the working directory, so run it from the repo root.
 */
export function checkZeroHeight(
  pages: ZeroHeightPageInput[],
  root: string,
): Problem[] {
  const componentsDir = join(root, 'components');
  const allNames = pages.map((p) => p.name);
  const problems: Problem[] = [];
  const known = {
    storyIds: readStoryIds(componentsDir),
    tokens: new Set([
      ...readTokenNames(join(root, 'tokens', 'css')).keys(),
      ...readComponentVars(componentsDir),
    ]),
  };

  for (const page of pages) {
    const folder = packageSlugFor(page.name);
    if (!folder) continue;
    problems.push(...compareZeroHeightReferences(page, known));
    const code = new Map<string, CodeProp>();
    for (const doc of propsForPage(
      page.name,
      folder,
      allNames,
      readProps(folder, componentsDir),
    )) {
      for (const p of doc.props as PropDoc[]) {
        if (p.values && !code.has(p.name)) {
          code.set(p.name, {
            values: p.values,
            default: p.default?.match(/^['"](.*)['"]$/)?.[1],
          });
        }
      }
    }
    problems.push(...compareZeroHeightPage(page, code));
  }
  return problems;
}

/** Reads the component pages from the live styleguide, or undefined when there are no credentials. */
async function fetchPages(
  only: string[] | undefined,
): Promise<ZeroHeightPageInput[] | undefined> {
  const creds = credentialsFromEnv(process.env);
  if (!creds) return undefined;
  const { text, client } = await connect(creds, 'mds-drift-check');
  try {
    // The team endpoint needs the styleguide id; a link URL is bound to one and rejects it.
    const listed = await text(
      'list-pages',
      creds.kind === 'headers' ? { styleguideId: STYLEGUIDE_ID } : {},
    );
    // A bad or revoked token comes back as a plain-text message, not JSON.
    let tree: { pages?: Record<string, unknown> } & Record<string, unknown>;
    try {
      tree = JSON.parse(listed) as typeof tree;
    } catch {
      throw new Error(
        `ZeroHeight list-pages failed: ${listed.slice(0, 200)}\nCheck ZEROHEIGHT_CLIENT_ID and ZEROHEIGHT_ACCESS_TOKEN (a regenerated or revoked token, or missing page:read / styleguide:read scopes).`,
      );
    }
    const refs = collectComponentPages(tree.pages ?? tree).filter(
      (p) => !only || only.includes(p.name.toLowerCase()),
    );
    const read = pageReader(text);
    const out: ZeroHeightPageInput[] = [];
    for (const ref of refs) {
      out.push({
        name: ref.name,
        url: ref.url,
        markdown: await read(ref.id, ref.name),
      });
    }
    return out;
  } finally {
    await client.close();
  }
}

async function main(): Promise<void> {
  const input = process.argv[2];
  if (!input || !existsSync(input)) {
    console.error(
      'Usage: tsx scripts/drift/check-drift.ts <code-connect/parse.json>',
    );
    process.exit(2);
  }
  const templates = JSON.parse(
    readFileSync(input, 'utf-8'),
  ) as ParsedTemplate[];
  const problems = checkFigmaVsCode(templates, resolve('.'));
  let ignored: IgnoreEntry[] = [];
  const sections: Section[] = [
    {
      name: 'Code Connect templates vs code',
      status: 'compared',
      detail: `${templates.length} templates`,
    },
  ];

  const args = process.argv.slice(3);
  if (args.includes('--figma')) {
    const ignoreFile = resolve('scripts', 'drift', 'drift-ignore.json');
    const ignores = existsSync(ignoreFile)
      ? parseIgnores(
          readFileSync(ignoreFile, 'utf-8'),
          'scripts/drift/drift-ignore.json',
        )
      : [];
    const fixtures = args[args.indexOf('--figma-fixtures') + 1];
    const token = process.env.FIGMA_ACCESS_TOKEN;
    const source = args.includes('--figma-fixtures')
      ? fixtureSource(
          JSON.parse(readFileSync(fixtures, 'utf-8')) as Record<
            string,
            string[]
          >,
        )
      : token
        ? apiSource(token)
        : undefined;
    if (source) {
      try {
        const {
          problems: found,
          compared,
          names,
          ignored: used,
        } = await checkFigmaVariants(
          templates,
          source,
          (t) =>
            `components/${basename(dirname(t._codeConnectFilePath ?? ''))}/${basename(t._codeConnectFilePath ?? '')}`,
          ignores,
        );
        ignored = used;
        if (!args.includes('--figma-fixtures')) {
          // Saved so the next run can use --figma-fixtures and not call Figma
          // again, which matters while the REST rate limit is tight.
          const saved = resolve('scratch', 'figma-component-sets.json');
          mkdirSync(dirname(saved), { recursive: true });
          writeFileSync(
            saved,
            JSON.stringify(Object.fromEntries(names), null, 2),
          );
        }
        sections.push({
          name: 'Figma component sets vs templates',
          status: 'compared',
          detail: `${compared} component sets`,
        });
        problems.push(...found);
      } catch (err) {
        // Rate limits and outages are not drift, so skip with a notice and keep going.
        if (!(err instanceof FigmaUnavailableError)) throw err;
        sections.push({
          name: 'Figma component sets vs templates',
          status: 'skipped',
          detail: err.message,
        });
      }
    } else {
      // Fork PRs have no secrets, so this is expected there and must not fail.
      sections.push({
        name: 'Figma component sets vs templates',
        status: 'skipped',
        detail: 'FIGMA_ACCESS_TOKEN is not set',
      });
    }
  }
  // `--storybook` takes a base URL (the hosted site or a local server).
  let storybook: Storybook | undefined;
  const sbArg = args.indexOf('--storybook');
  if (sbArg >= 0) {
    const base = args[sbArg + 1];
    if (!base || base.startsWith('--')) {
      throw new Error('--storybook needs a URL, e.g. http://localhost:6006');
    }
    try {
      storybook = await fetchStorybook(base);
      problems.push(
        ...compareStorybook(
          storybook,
          readStoryIds(resolve('components')),
          componentSlugs(resolve('.')),
          { deployLags: new URL(base).hostname !== 'localhost' },
        ),
      );
      sections.push({
        name: 'Storybook vs repo',
        status: 'compared',
        detail: `${storybook.entries.size} entries from ${base}`,
      });
    } catch (err) {
      // An unreachable Storybook is not drift, so skip rather than fail.
      sections.push({
        name: 'Storybook vs repo',
        status: 'skipped',
        detail: err instanceof Error ? err.message : String(err),
      });
    }
  }
  if (args.includes('--zeroheight')) {
    const i = args.indexOf('--components');
    const only =
      i >= 0
        ? args[i + 1]?.split(',').map((n) => n.trim().toLowerCase())
        : undefined;
    const pages = await fetchPages(only);
    if (pages) {
      sections.push({
        name: 'ZeroHeight pages vs code',
        status: 'compared',
        detail: `${pages.length} pages`,
      });
      problems.push(...checkZeroHeight(pages, resolve('.')));
      if (storybook) {
        for (const page of pages) {
          problems.push(
            ...compareZeroHeightLinks(
              page.name,
              page.url,
              readStoryRefs(page.markdown),
              storybook,
            ),
          );
        }
      }
    } else {
      // Fork PRs have no secrets, so this is expected there and must not fail.
      sections.push({
        name: 'ZeroHeight pages vs code',
        status: 'skipped',
        detail:
          'no ZeroHeight credentials: set ZEROHEIGHT_MCP_URL, or ZEROHEIGHT_CLIENT_ID and ZEROHEIGHT_ACCESS_TOKEN',
      });
    }
  }

  const errors = problems.filter((p) => p.severity !== 'warning');
  const warnings = problems.length - errors.length;
  for (const s of sections.filter((x) => x.status === 'skipped')) {
    console.log(`Skipped ${s.name}: ${s.detail}.`);
    // A notice shows on the PR's checks page, so a skipped comparison on a fork is visible.
    if (process.env.GITHUB_ACTIONS) {
      console.log(
        `::notice title=drift-check::Skipped ${s.name}: ${s.detail}.`,
      );
    }
  }
  if (process.env.GITHUB_ACTIONS) {
    for (const p of problems) {
      // GitHub Actions turns this syntax into an annotation on the run.
      console.error(
        `::${p.severity === 'warning' ? 'warning' : 'error'} title=${p.check}${p.file ? `,file=${p.file}` : ''}::${p.message}${p.source ? ` (${p.source})` : ''}`,
      );
    }
  }
  // CI has the annotations, so it only writes a report when asked to.
  const i = args.indexOf('--report');
  const reportPath = args.includes('--no-report')
    ? undefined
    : i >= 0
      ? resolve(args[i + 1])
      : process.env.GITHUB_ACTIONS
        ? undefined
        : resolve('scratch', 'drift-report.md');
  if (reportPath) {
    mkdirSync(dirname(reportPath), { recursive: true });
    writeFileSync(
      reportPath,
      renderReport(problems, sections, new Date(), ignored),
    );
    console.log(`Report: ${reportPath}`);
  }
  // Unlike the report, JSON is only written when asked for, so tools can opt in.
  const j = args.indexOf('--json');
  if (j >= 0) {
    const next = args[j + 1];
    const jsonPath = resolve(
      next && !next.startsWith('--') ? next : 'scratch/drift-report.json',
    );
    mkdirSync(dirname(jsonPath), { recursive: true });
    writeFileSync(
      jsonPath,
      renderJson(problems, sections, new Date(), ignored),
    );
    console.log(`JSON: ${jsonPath}`);
  }
  console.log(
    `${errors.length} error(s), ${warnings} warning(s) across ${sections.filter((s) => s.status === 'compared').length} comparison(s).`,
  );
  process.exit(errors.length ? 1 : 0);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  main().catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
