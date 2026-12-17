/**
 * Story ids defined by the repo's `*.stories.tsx` files, computed the way
 * Storybook computes them, so a ZeroHeight link such as
 * `iframe.html?id=components-button--default-primary` can be checked without
 * running Storybook.
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { storyNameFromExport, toId } from 'storybook/internal/csf';
import ts from 'typescript';

/** The string `title` of a stories file's default export (`export default meta` or an inline object). */
function readTitle(sf: ts.SourceFile): string | undefined {
  const unwrap = (e: ts.Expression): ts.Expression =>
    ts.isSatisfiesExpression(e) || ts.isAsExpression(e)
      ? unwrap(e.expression)
      : e;
  const titleOf = (e: ts.Expression): string | undefined => {
    const obj = unwrap(e);
    if (!ts.isObjectLiteralExpression(obj)) return undefined;
    for (const p of obj.properties) {
      if (
        ts.isPropertyAssignment(p) &&
        p.name.getText(sf) === 'title' &&
        ts.isStringLiteralLike(p.initializer)
      ) {
        return p.initializer.text;
      }
    }
    return undefined;
  };

  const decls = new Map<string, ts.Expression>();
  let exported: ts.Expression | undefined;
  sf.forEachChild((n) => {
    if (ts.isVariableStatement(n)) {
      for (const d of n.declarationList.declarations) {
        if (ts.isIdentifier(d.name) && d.initializer) {
          decls.set(d.name.text, d.initializer);
        }
      }
    } else if (ts.isExportAssignment(n)) {
      exported = n.expression;
    }
  });
  if (!exported) return undefined;
  const target = unwrap(exported);
  return titleOf(
    ts.isIdentifier(target) ? (decls.get(target.text) ?? target) : target,
  );
}

/** Names of `export const X` story exports. */
function readExports(sf: ts.SourceFile): string[] {
  const out: string[] = [];
  sf.forEachChild((n) => {
    if (
      ts.isVariableStatement(n) &&
      n.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
    ) {
      for (const d of n.declarationList.declarations) {
        if (ts.isIdentifier(d.name)) out.push(d.name.text);
      }
    }
  });
  return out;
}

function storiesFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return storiesFiles(full);
    return /\.stories\.tsx?$/.test(name) ? [full] : [];
  });
}

/**
 * Every story id the repo defines, plus `<title>--docs` for each file because
 * the stories carry the `autodocs` tag (AGENTS.md) and ZeroHeight links to docs pages.
 */
export function readStoryIds(componentsDir: string): Set<string> {
  const ids = new Set<string>();
  for (const file of storiesFiles(componentsDir)) {
    const sf = ts.createSourceFile(
      file,
      readFileSync(file, 'utf-8'),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    const title = readTitle(sf);
    if (!title) continue;
    ids.add(toId(title, 'Docs'));
    for (const name of readExports(sf)) {
      ids.add(toId(title, storyNameFromExport(name)));
    }
  }
  return ids;
}
