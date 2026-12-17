/**
 * Compares a running Storybook (the hosted site, or `http://localhost:6006`)
 * with the repo and with ZeroHeight.
 *
 * Two files describe a Storybook. `index.json` lists every story with its id
 * and source file; `manifests/components.json` has each component's docs
 * description and the props react-docgen could read. Neither can compare
 * variants: props are covered by the code and Figma checks.
 */

import type { Problem } from '../check-generated';
import { finding } from './drift-kinds';

export interface IndexEntry {
  id: string;
  type: 'story' | 'docs';
  importPath: string;
}

export interface ManifestComponent {
  name: string;
  /** `./components/<slug>/<File>.stories.tsx` */
  path: string;
  description?: string;
  reactDocgen?: { props?: Record<string, unknown> };
}

export interface Storybook {
  /** Story and docs entries by id. */
  entries: Map<string, IndexEntry>;
  /** Absent when an older Storybook does not serve a manifest. */
  components?: ManifestComponent[];
  indexUrl: string;
  manifestUrl: string;
}

async function getJson<T>(
  url: string,
  fetcher: typeof fetch,
  what: string,
): Promise<T> {
  const res = await fetcher(url);
  if (!res.ok)
    throw new Error(`Storybook ${what} ${url} answered ${res.status}`);
  return (await res.json()) as T;
}

export async function fetchStorybook(
  base: string,
  fetcher: typeof fetch = fetch,
): Promise<Storybook> {
  const root = base.replace(/\/+$/, '');
  const indexUrl = `${root}/index.json`;
  const manifestUrl = `${root}/manifests/components.json`;
  const index = await getJson<{ entries?: Record<string, IndexEntry> }>(
    indexUrl,
    fetcher,
    'index',
  );
  if (!index.entries) throw new Error(`${indexUrl} is not a Storybook index`);
  // The manifest is newer than the index, so an older Storybook may lack it.
  const manifest = await getJson<{
    components?: Record<string, ManifestComponent>;
  }>(manifestUrl, fetcher, 'manifest').catch(() => undefined);
  return {
    entries: new Map(Object.entries(index.entries)),
    components: manifest?.components
      ? Object.values(manifest.components)
      : undefined,
    indexUrl,
    manifestUrl,
  };
}

const slugOf = (c: ManifestComponent): string | undefined =>
  c.path.match(/^\.\/components\/([^/]+)\//)?.[1];

/**
 * `deployLags` is true for a hosted site built from `main`: a story the repo
 * has and the site lacks is then expected, so it is a warning, not an error.
 */
export function compareStorybook(
  sb: Storybook,
  repoIds: Set<string>,
  slugs: string[],
  opts: { deployLags: boolean },
): Problem[] {
  const problems: Problem[] = [];
  const severity = opts.deployLags ? ('warning' as const) : undefined;

  for (const id of [...repoIds].filter((i) => !sb.entries.has(i)).sort()) {
    problems.push(
      finding('story-not-served', {
        severity,
        source: sb.indexUrl,
        values: [id],
        message: `Story "${id}" is in the repo but the Storybook does not serve it. ${opts.deployLags ? 'The deploy may be behind the branch.' : 'Rebuild Storybook, or check the story file.'}`,
      }),
    );
  }

  const folders = [...sb.entries.values()].map((e) => e.importPath);
  for (const slug of slugs) {
    if (folders.some((p) => p.startsWith(`./components/${slug}/`))) continue;
    problems.push(
      finding('component-without-stories', {
        severity: 'warning',
        source: sb.indexUrl,
        component: slug,
        message: `${slug}: the Storybook serves no stories for components/${slug}/. Add a stories file.`,
      }),
    );
  }

  for (const c of sb.components ?? []) {
    const slug = slugOf(c);
    if (!slug) continue; // docs pages, not components
    const common = {
      severity: 'warning' as const,
      source: sb.manifestUrl,
      component: c.name,
      file: c.path,
    };
    // "Combobox as ComponentType<…>" is what docgen prints for a wrapped
    // export, so an odd name and missing props have the same cause.
    if (!c.reactDocgen?.props || !/^[A-Za-z][A-Za-z0-9]*$/.test(c.name)) {
      problems.push(
        finding('docs-props-unreadable', {
          ...common,
          message: `${c.name}: Storybook could not read the props of components/${slug}/, so its docs show none. Point meta.component at the exported component.`,
        }),
      );
    } else if (!c.description?.trim()) {
      problems.push(
        finding('docs-description-missing', {
          ...common,
          message: `${c.name}: the Storybook docs have no description. Add a JSDoc comment to the component.`,
        }),
      );
    }
  }
  return problems;
}

/** ZeroHeight links to stories that the Storybook does not serve. */
export function compareZeroHeightLinks(
  pageName: string,
  pageUrl: string | undefined,
  linked: string[],
  sb: Storybook,
): Problem[] {
  return linked
    .filter((id) => !sb.entries.has(id))
    .map((id) =>
      finding('page-story-not-served', {
        source: pageUrl,
        component: pageName,
        values: [id],
        message: `${pageName}: the zeroheight page links to "${id}", which the Storybook at ${sb.indexUrl} does not serve. Update the link.`,
      }),
    );
}
