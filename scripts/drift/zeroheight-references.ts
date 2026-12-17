/**
 * Things a ZeroHeight page points at that the repo can confirm exist: Storybook
 * stories and `--mds-*` custom properties.
 */

/** Hosts a page's Storybook links point at: the published Storybook. */
const STORYBOOK_HOST = 'moodlehq.github.io';
const STORYBOOK_PATH = '/design-system';

/**
 * Story ids linked from the page, from `iframe.html?id=…` and
 * `?path=/story/…` / `?path=/docs/…` URLs on the published Storybook.
 */
export function readStoryRefs(md: string): string[] {
  const ids = new Set<string>();
  for (const [raw] of md.matchAll(/https?:\/\/[^\s)\]>"'<]+/g)) {
    let url: URL;
    try {
      url = new URL(raw);
    } catch {
      continue;
    }
    if (url.hostname !== STORYBOOK_HOST) continue;
    if (!url.pathname.startsWith(STORYBOOK_PATH)) continue;
    const id =
      url.searchParams.get('id') ??
      url.searchParams.get('path')?.match(/^\/(?:story|docs)\/(.+)$/)?.[1];
    // Storybook ids always have a `--`; anything else is a component-level link.
    if (id?.includes('--')) ids.add(id);
  }
  return [...ids].sort();
}

/**
 * Full `--mds-*` custom property names in the page text. A prefix such as
 * `--mds-spacing-*` or `--mds-button-` names a family, not a token, so it is skipped.
 */
export function readTokenRefs(md: string): string[] {
  const tokens = new Set<string>();
  for (const m of md.matchAll(/--mds-[a-z0-9]+(?:-[a-z0-9]+)*(?![\w*-])/g)) {
    tokens.add(m[0]);
  }
  return [...tokens].sort();
}
