import { describe, expect, it } from 'vitest';

import { readFigmaProps } from './code-connect-props';

const wrap = (body: string, example: string): string =>
  `const figma = require('figma');\n${body}\nconst template = { example: ${example} };`;

describe('readFigmaProps', () => {
  it('reads the mapped values of a getEnum, not the Figma option names', () => {
    const t = wrap(
      `const size = figma.selectedInstance.getEnum('Size', { sm: 'sm', 'md (default)': 'md' });`,
      "figma.code`<X${figma.helpers.react.renderProp('size', size)}/>`",
    );
    expect(readFigmaProps(t).get('size')).toEqual(['md', 'sm']);
  });

  it('flattens a getEnum nested inside another getEnum', () => {
    const t = wrap(
      `const variant = figma.selectedInstance.getEnum('Variant', {
        primary: figma.selectedInstance.getEnum('Style', { fill: 'primary', outline: 'outline-primary' }),
        ghost: 'ghost',
      });`,
      "figma.code`<X${figma.helpers.react.renderProp('variant', variant)}/>`",
    );
    expect(readFigmaProps(t).get('variant')).toEqual([
      'ghost',
      'outline-primary',
      'primary',
    ]);
  });

  it('takes both branches of a conditional and follows identifiers', () => {
    const t = wrap(
      `const a = figma.selectedInstance.getEnum('A', { x: 'one' });
       const b = cond ? a : 'two';`,
      "figma.code`<X${figma.helpers.react.renderProp('p', b)}/>`",
    );
    expect(readFigmaProps(t).get('p')).toEqual(['one', 'two']);
  });

  it('ignores booleans and does not loop on self-referencing declarations', () => {
    const t = wrap(
      `const disabled = figma.selectedInstance.getEnum('State', { disabled: true });
       const loop = loop;`,
      "figma.code`<X${figma.helpers.react.renderProp('disabled', disabled)}${figma.helpers.react.renderProp('l', loop)}/>`",
    );
    expect(readFigmaProps(t).size).toBe(0);
  });

  it('reads literal attributes on the root element only', () => {
    const t = wrap(
      '',
      'figma.code`<Tag type="link" onRemove={() => { }} href="#"><Button variant="secondary"/></Tag>`',
    );
    const props = readFigmaProps(t);
    expect(props.get('type')).toEqual(['link']);
    expect(props.get('href')).toEqual(['#']);
    expect(props.has('variant')).toBe(false);
  });

  it('finds the root tag across ${} holes', () => {
    const t = wrap(
      `const v = figma.selectedInstance.getEnum('V', { a: 'dark' });`,
      'figma.code`<Tooltip${figma.helpers.react.renderProp(\'variant\', v)} placement="top"><Button variant="secondary"/></Tooltip>`',
    );
    const props = readFigmaProps(t);
    expect(props.get('variant')).toEqual(['dark']);
    expect(props.get('placement')).toEqual(['top']);
  });

  it('returns nothing for a template with no mappings', () => {
    expect(readFigmaProps(wrap('', 'figma.code`<X/>`')).size).toBe(0);
  });
});
