import { describe, expect, it } from 'vitest';

import { readStoryRefs, readTokenRefs } from './zeroheight-references';

describe('readStoryRefs', () => {
  it('reads ids from iframe and manager URLs on the published Storybook', () => {
    const md = `[A](https://moodlehq.github.io/design-system/iframe.html?id=components-button--default-primary)
[B](https://moodlehq.github.io/design-system/?path=/story/components-modal--default)
[C](https://moodlehq.github.io/design-system/?path=/docs/components-combobox--docs)`;
    expect(readStoryRefs(md)).toEqual([
      'components-button--default-primary',
      'components-combobox--docs',
      'components-modal--default',
    ]);
  });

  it('ignores other hosts, component-level links and duplicates', () => {
    const md = `https://example.com/iframe.html?id=components-fake--x
https://moodlehq.github.io/design-system/?path=/docs/components-button
https://moodlehq.github.io/other-site/iframe.html?id=components-fake--y
https://moodlehq.github.io/design-system/iframe.html?id=components-a--b&viewMode=story
https://moodlehq.github.io/design-system/iframe.html?id=components-a--b`;
    expect(readStoryRefs(md)).toEqual(['components-a--b']);
  });
});

describe('readTokenRefs', () => {
  it('reads full token names', () => {
    expect(
      readTokenRefs(
        'Leave --mds-spacing-xs (8px) of space. Use `--mds-text-default`, then --mds-border-radius-xs.',
      ),
    ).toEqual([
      '--mds-border-radius-xs',
      '--mds-spacing-xs',
      '--mds-text-default',
    ]);
  });

  it('skips prefixes and wildcards, which name a family, not a token', () => {
    expect(
      readTokenRefs('--mds-spacing-* and --mds-button- and --mds-'),
    ).toEqual([]);
  });

  it('does not take trailing punctuation as part of the name', () => {
    expect(readTokenRefs('Use --mds-focus-default.')).toEqual([
      '--mds-focus-default',
    ]);
  });
});
