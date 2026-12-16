import { describe, expect, it } from 'vitest';

import { syntaxErrors } from './check-code-connect-syntax';

describe('syntaxErrors', () => {
  it('accepts a valid template', () => {
    expect(syntaxErrors('a.figma.ts', 'const x = { a: 1 };\n')).toEqual([]);
  });

  it('reports a syntax error with its position', () => {
    const [err] = syntaxErrors('a.figma.ts', 'const x = {\n');
    expect(err).toMatch(/^a\.figma\.ts:\d+:\d+ /);
  });
});
