import { describe, expect, it } from 'vitest';

import { protectCssMathFunctions } from './legacy-scss';

describe('protectCssMathFunctions', () => {
  it('capitalises max() so LibSass does not evaluate it', () => {
    expect(
      protectCssMathFunctions(
        'line-height: max(var(--mds-line-height-paragraph-xs), 16px);',
      ),
    ).toBe('line-height: Max(var(--mds-line-height-paragraph-xs), 16px);');
  });

  it('capitalises min() and handles nested calc()', () => {
    expect(
      protectCssMathFunctions(
        'max-block-size: min(560px, calc(100dvh - 64px));',
      ),
    ).toBe('max-block-size: Min(560px, calc(100dvh - 64px));');
  });

  it('rewrites every occurrence, including nested ones', () => {
    expect(protectCssMathFunctions('width: min(1px, max(2px, 3px));')).toBe(
      'width: Min(1px, Max(2px, 3px));',
    );
  });

  it('leaves properties, media features and other functions alone', () => {
    const css = [
      '@media (min-width: 600px) { a { max-width: 10px; } }',
      'a { --my-max(: 1; margin: calc(1px + 2px); width: clamp(1px, 2px, 3px); }',
      'a { color: var(--min-color); }',
    ].join('\n');

    expect(protectCssMathFunctions(css)).toBe(css);
  });

  it('does not rewrite text inside strings', () => {
    const css = [
      'a::before { content: "max(1, 2)"; }',
      "a::after { content: 'min(1, 2)'; }",
      'a { content: "say \\"max(1)\\" then"; width: max(1px, 2px); }',
    ].join('\n');

    expect(protectCssMathFunctions(css)).toBe(
      css.replace('width: max(', 'width: Max('),
    );
  });

  it('does not rewrite url() payloads', () => {
    const css = [
      'a { background: url("https://example.com/min(icon).svg"); }',
      "a { background: url('/icons/max(icon).svg'); }",
      'a { background: url(/icons/min(icon).svg); }',
      'a { background: URL( "/icons/max(icon).svg" ); }',
    ].join('\n');

    expect(protectCssMathFunctions(css)).toBe(css);
  });

  it('does not rewrite comments but still rewrites code after them', () => {
    expect(
      protectCssMathFunctions('/* max(1, 2) */ a { width: min(1px, 2px); }'),
    ).toBe('/* max(1, 2) */ a { width: Min(1px, 2px); }');
  });

  it('is idempotent', () => {
    const once = protectCssMathFunctions('a { width: max(1px, 2px); }');

    expect(protectCssMathFunctions(once)).toBe(once);
  });
});
