/**
 * Reads the Figma side of a Code Connect mapping out of `figma connect parse`
 * output (the `code-connect-parse` CI artifact, MDS-729).
 *
 * Every template is `isParserless`, so `template` is JavaScript source and not
 * structured data. This walks it with the TypeScript compiler and returns, for
 * each React prop the template renders through `renderProp('prop', value)`,
 * the string values Figma can send to it.
 *
 * Props set as literal JSX attributes inside `figma.code` (Tag writes
 * `type="link"`) are included too, since they are values Figma can send.
 *
 * Only string values are returned. Booleans, JSX elements and plain strings
 * rendered by `getString` are not variants or sizes, so they are not drift
 * candidates.
 */

import ts from 'typescript';

/** One entry of the `figma connect parse` JSON array (only the fields used here). */
export interface ParsedTemplate {
  component: string;
  template: string;
  /** The Figma node the template is published against. */
  figmaNode?: string;
  _codeConnectFilePath?: string;
}

/** React prop name -> the string values Figma can map to it, sorted. */
export type FigmaProps = Map<string, string[]>;

const isFigmaCall = (n: ts.Node, method: string): n is ts.CallExpression =>
  ts.isCallExpression(n) &&
  ts.isPropertyAccessExpression(n.expression) &&
  n.expression.name.text === method;

/** `figma.code` as a template tag. */
const isFigmaTag = (tag: ts.Expression): boolean =>
  ts.isPropertyAccessExpression(tag) && tag.name.text === 'code';

/**
 * The opening tag of the first element in a `figma.code` template, up to its
 * closing `>`. Attributes further in belong to nested components (Tooltip's
 * example wraps a `<Button variant="secondary">`), so they are not the root
 * component's props. Braces are tracked so the `>` of an `onRemove={() => {}}`
 * arrow does not end the tag early.
 */
function rootOpeningTag(text: string): string {
  let depth = 0;
  let quote = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === quote) quote = '';
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '{') depth++;
    else if (c === '}') depth--;
    else if (c === '>' && depth === 0 && text[i - 1] !== '=') {
      return text.slice(0, i);
    }
  }
  return text;
}

/**
 * The string values an expression can evaluate to. A `getEnum` contributes the
 * values of every option, so nested enums (Button maps Variant then Style) are
 * flattened. The option keys are Figma names, not code values
 * (`'md (default)'` is sent as `md`), so only the mapped values are read.
 */
function valuesOf(
  expr: ts.Expression,
  decls: Map<string, ts.Expression>,
  seen: Set<string> = new Set(),
): string[] {
  if (ts.isStringLiteralLike(expr)) return [expr.text];
  if (ts.isParenthesizedExpression(expr)) {
    return valuesOf(expr.expression, decls, seen);
  }
  if (ts.isConditionalExpression(expr)) {
    return [
      ...valuesOf(expr.whenTrue, decls, seen),
      ...valuesOf(expr.whenFalse, decls, seen),
    ];
  }
  if (ts.isIdentifier(expr)) {
    const target = decls.get(expr.text);
    // `seen` stops a self-referencing declaration from recursing forever.
    if (!target || seen.has(expr.text)) return [];
    return valuesOf(target, decls, new Set(seen).add(expr.text));
  }
  if (isFigmaCall(expr, 'getEnum')) {
    const options = expr.arguments[1];
    if (!options || !ts.isObjectLiteralExpression(options)) return [];
    return options.properties.flatMap((p) =>
      ts.isPropertyAssignment(p) ? valuesOf(p.initializer, decls, seen) : [],
    );
  }
  return [];
}

/** Figma props a template renders, keyed by the React prop they feed. */
export function readFigmaProps(template: string): FigmaProps {
  const sf = ts.createSourceFile(
    'template.js',
    template,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.JS,
  );

  // Top-level `const x = ...` declarations, so `renderProp('size', size)` can
  // be traced back to the getEnum that defines `size`.
  const decls = new Map<string, ts.Expression>();
  sf.forEachChild((n) => {
    if (!ts.isVariableStatement(n)) return;
    for (const d of n.declarationList.declarations) {
      if (ts.isIdentifier(d.name) && d.initializer) {
        decls.set(d.name.text, d.initializer);
      }
    }
  });

  const found = new Map<string, Set<string>>();
  const add = (prop: string, values: string[]): void => {
    if (!values.length) return;
    const set = found.get(prop) ?? new Set<string>();
    values.forEach((v) => set.add(v));
    found.set(prop, set);
  };
  const visit = (n: ts.Node): void => {
    if (ts.isTaggedTemplateExpression(n) && isFigmaTag(n.tag)) {
      const t = n.template;
      // \0 marks each `${...}` hole so the opening tag can span them.
      const text = ts.isNoSubstitutionTemplateLiteral(t)
        ? t.text
        : t.head.text +
          t.templateSpans.map((s) => `\0${s.literal.text}`).join('');
      for (const m of rootOpeningTag(text).matchAll(
        /\s([A-Za-z][\w-]*)="([^"]*)"/g,
      )) {
        add(m[1], [m[2]]);
      }
    }
    if (isFigmaCall(n, 'renderProp')) {
      const [name, value] = n.arguments;
      if (name && value && ts.isStringLiteralLike(name)) {
        add(name.text, valuesOf(value, decls));
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);

  return new Map(
    [...found].map(([prop, values]) => [prop, [...values].sort()]),
  );
}
