import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { readStoryIds } from './storybook-ids';

let dir: string;
const write = (path: string, content: string): void => {
  const full = join(dir, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
};

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'story-ids-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('readStoryIds', () => {
  it('builds ids from the title and export names the way Storybook does', () => {
    write(
      'button/Button.stories.tsx',
      `const meta = { title: 'Components/Button', component: Button } satisfies Meta<typeof Button>;
export default meta;
export const DefaultPrimary: Story = {};
export const WithIcons: Story = {};
const notAStory = 1;`,
    );
    const ids = readStoryIds(dir);
    expect(ids.has('components-button--default-primary')).toBe(true);
    expect(ids.has('components-button--with-icons')).toBe(true);
    expect(ids.has('components-button--docs')).toBe(true);
    expect([...ids].some((i) => i.includes('not-a-story'))).toBe(false);
  });

  it('uses the full title path, so a nested title changes the id', () => {
    write(
      'radio/Radio.stories.tsx',
      `export default { title: 'Components/Radio/Radio' } as Meta;
export const Default = {};`,
    );
    const ids = readStoryIds(dir);
    expect(ids.has('components-radio-radio--default')).toBe(true);
    // The id before the title was nested, which a page may still link to.
    expect(ids.has('components-radio--default')).toBe(false);
  });

  it('skips a file with no readable title', () => {
    write('x/X.stories.tsx', `export const Orphan = {};`);
    expect(readStoryIds(dir).size).toBe(0);
  });

  it('finds stories in nested folders', () => {
    write(
      'a/b/Deep.stories.tsx',
      `export default { title: 'Deep' };\nexport const One = {};`,
    );
    expect(readStoryIds(dir).has('deep--one')).toBe(true);
  });
});
