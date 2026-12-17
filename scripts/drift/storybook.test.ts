import { describe, expect, it } from 'vitest';

import {
  compareStorybook,
  compareZeroHeightLinks,
  fetchStorybook,
  type IndexEntry,
  type ManifestComponent,
  type Storybook,
} from './storybook';

const btn = './components/button/Button.stories.tsx';
const entry = (id: string, importPath = btn): IndexEntry => ({
  id,
  type: 'story',
  importPath,
});
const comp = (over: Partial<ManifestComponent> = {}): ManifestComponent => ({
  name: 'Button',
  path: btn,
  description: 'A button.',
  reactDocgen: { props: {} },
  ...over,
});
const sb = (
  entries: IndexEntry[],
  components: ManifestComponent[] = [comp()],
): Storybook => ({
  entries: new Map(entries.map((e) => [e.id, e])),
  components,
  indexUrl: 'http://sb/index.json',
  manifestUrl: 'http://sb/manifests/components.json',
});
const run = (s: Storybook, repo: string[], lag = false) =>
  compareStorybook(s, new Set(repo), ['button'], { deployLags: lag });

describe('compareStorybook', () => {
  it('is quiet when both sides agree', () => {
    expect(
      run(sb([entry('components-button--a')]), ['components-button--a']),
    ).toEqual([]);
  });

  it('reports a repo story the Storybook lacks, as a warning when the deploy lags', () => {
    const s = sb([entry('components-button--a')]);
    const repo = ['components-button--a', 'components-button--b'];
    expect(run(s, repo, true)[0].severity).toBe('warning');
    const local = run(s, repo)[0];
    expect(local.severity).toBeUndefined();
    expect(local.kind).toBe('story-not-served');
    expect(local.check).toBe('drift-storybook-index');
    expect(local.source).toBe('http://sb/index.json');
  });

  it('flags a component with no stories', () => {
    const out = compareStorybook(
      sb([entry('x--a')]),
      new Set(['x--a']),
      ['badge'],
      {
        deployLags: false,
      },
    );
    expect(out[0].message).toContain('badge: the Storybook serves no stories');
  });

  it('flags unreadable props and odd names as one problem', () => {
    const none = comp({ reactDocgen: undefined });
    const odd = comp({ name: 'Combobox as Foo<Bar>' });
    const out = run(sb([entry('a--b')], [none, odd]), ['a--b']);
    expect(out.map((p) => p.kind)).toEqual([
      'docs-props-unreadable',
      'docs-props-unreadable',
    ]);
  });

  it('flags a missing description and skips docs pages', () => {
    const out = run(
      sb(
        [entry('a--b')],
        [
          comp({ description: ' ' }),
          comp({
            path: './docs/Intro.stories.tsx',
            name: 'Intro',
            description: '',
          }),
        ],
      ),
      ['a--b'],
    );
    expect(out).toHaveLength(1);
    expect(out[0].kind).toBe('docs-description-missing');
    expect(out[0].file).toBe(btn);
  });

  it('skips the docs checks when the Storybook has no manifest', () => {
    const s = { ...sb([entry('a--b')]), components: undefined };
    expect(run(s, ['a--b'])).toEqual([]);
  });
});

describe('compareZeroHeightLinks', () => {
  it('flags links the Storybook does not serve', () => {
    const out = compareZeroHeightLinks(
      'Button',
      'https://zh/page',
      ['components-button--a', 'components-button--gone'],
      sb([entry('components-button--a')]),
    );
    expect(out).toHaveLength(1);
    expect(out[0].source).toBe('https://zh/page');
  });
});

describe('fetchStorybook', () => {
  const reply = (body: unknown, ok = true, status = 200) => ({
    ok,
    status,
    json: async () => body,
  });

  it('reads index and manifest, tolerates no manifest, and fails on a bad index', async () => {
    const urls: string[] = [];
    const serve = (manifestOk: boolean) =>
      (async (url: string) => {
        urls.push(url);
        if (url.endsWith('/index.json')) {
          return reply({ entries: { a: entry('a') } });
        }
        return manifestOk
          ? reply({ components: { c: comp() } })
          : reply({}, false, 404);
      }) as unknown as typeof fetch;

    const full = await fetchStorybook('http://localhost:6006/', serve(true));
    expect(urls).toEqual([
      'http://localhost:6006/index.json',
      'http://localhost:6006/manifests/components.json',
    ]);
    expect(full.components).toHaveLength(1);
    expect(
      (await fetchStorybook('http://x', serve(false))).components,
    ).toBeUndefined();
    const bad = (async () => reply({}, false, 404)) as unknown as typeof fetch;
    await expect(fetchStorybook('http://x', bad)).rejects.toThrow('404');
  });
});
