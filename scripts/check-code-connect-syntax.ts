/**
 * Syntax-checks every components/**\/*.figma.ts template.
 *
 *   npx tsx scripts/check-code-connect-syntax.ts
 *
 * `figma connect parse` exits 0 even when a template has a syntax error, and
 * tsc skips these files (tsconfig.json excludes *.figma.ts), so nothing else in
 * CI would catch one. This transpiles each file in isolation and fails on any
 * syntactic diagnostic. It does not type-check, which the Figma template
 * globals would make noisy.
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

/** Syntax errors in one file, as `file:line:col message`. */
export function syntaxErrors(file: string, source: string): string[] {
  const { diagnostics = [] } = ts.transpileModule(source, {
    fileName: file,
    reportDiagnostics: true,
  });
  return diagnostics.map((d) => {
    const { line, character } = d.file
      ? d.file.getLineAndCharacterOfPosition(d.start ?? 0)
      : { line: 0, character: 0 };
    return `${file}:${line + 1}:${character + 1} ${ts.flattenDiagnosticMessageText(d.messageText, '\n')}`;
  });
}

function main(): void {
  const files = walk(resolve('components')).filter((f) =>
    f.endsWith('.figma.ts'),
  );
  const errors = files.flatMap((f) =>
    syntaxErrors(f, readFileSync(f, 'utf-8')),
  );
  for (const e of errors) console.error(`::error title=code-connect::${e}`);
  if (errors.length) process.exit(1);
  console.log(`${files.length} Code Connect template(s) parse cleanly.`);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  main();
}
