import { describe, expect, it } from 'vitest';

import { bumpVersion } from './bump-guidance-version';

describe('bumpVersion', () => {
  it('rewrites package, CDN, unpkg and DTCG references', () => {
    const input = [
      'package: "@moodlehq/design-system@5.5.0"',
      'https://cdn.jsdelivr.net/npm/@moodlehq/design-system@5.5.0/dist/guidance/index.md',
      'https://unpkg.com/@moodlehq/design-system@5.5.0/dist/components/alert/Alert.d.ts',
      'https://raw.githubusercontent.com/moodlehq/design-system/design-system-v5.5.0/tokens/dtcg/x.json',
      'Package: @moodlehq/design-system@5.5.0.',
    ].join('\n');
    const out = bumpVersion(input, '5.6.0');
    expect(out).not.toContain('5.5.0');
    expect(out.match(/5\.6\.0/g)).toHaveLength(5);
    expect(out).toContain('@moodlehq/design-system@5.6.0.');
  });

  it('is idempotent and leaves unrelated versions alone', () => {
    const input = 'react@18.3.1 and @moodlehq/design-system@5.6.0';
    expect(bumpVersion(bumpVersion(input, '5.6.0'), '5.6.0')).toBe(input);
  });
});
