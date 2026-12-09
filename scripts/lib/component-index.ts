import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

export interface GuidanceInfo {
  intro?: string;
  useInstead?: string[];
  lookAlikes?: string[];
}

export interface SubcomponentIndexItem {
  name: string;
  purpose: string;
  exportName: string;
  /** Guidance page for this part, when it has one of its own (RadioGroup). */
  guidancePath?: string;
  implementationPath: string;
}

export function findFirstExisting(filePaths: string[]): string | undefined {
  return filePaths.find((filePath) => fs.existsSync(filePath));
}

/**
 * Reads the generated guidance for a component. The intro comes from the page;
 * useInstead and lookAlikes from the structured rules.json sidecar, so nothing
 * is scraped from rendered prose.
 */
export function readGuidance(
  guidanceDir: string,
  slug: string,
): GuidanceInfo | undefined {
  const file = path.join(guidanceDir, `${slug}.md`);
  if (!fs.existsSync(file)) return undefined;
  const md = fs.readFileSync(file, 'utf-8');
  const intro = md.match(/^# .+\n\n(?!#)(.+)\n/m)?.[1]?.trim();
  const rulesFile = path.join(guidanceDir, `${slug}.rules.json`);
  const rules = fs.existsSync(rulesFile)
    ? (JSON.parse(fs.readFileSync(rulesFile, 'utf-8')) as GuidanceInfo)
    : {};
  return {
    intro,
    useInstead: rules.useInstead?.length ? rules.useInstead : undefined,
    lookAlikes: rules.lookAlikes?.length ? rules.lookAlikes : undefined,
  };
}

/** Text of the JSDoc block directly above the component's export. */
export function readJsDoc(file: string, name: string): string | undefined {
  const src = fs.readFileSync(file, 'utf-8');
  const block = src.match(
    new RegExp(
      `/\\*\\*((?:(?!\\*/)[\\s\\S])*?)\\*/\\s*export (?:const|function) ${name}\\b`,
    ),
  )?.[1];
  const text = block
    ?.split('\n')
    .map((l) => l.replace(/^\s*\*\s?/, '').trim())
    .filter((l) => l && !l.startsWith('@'))
    .join(' ');
  return text || undefined;
}

interface BarrelExport {
  /** Name consumers import (the `Y` in `export { X as Y }`). */
  name: string;
  /** Name declared in the source file, where the JSDoc lives. */
  localName: string;
  /** Source file basename, without extension. */
  file: string;
}

function resolveSource(dir: string, file: string): string | undefined {
  return findFirstExisting(
    ['.tsx', '.ts'].map((ext) => path.join(dir, `${file}${ext}`)),
  );
}

/** PascalCase, so not an ALL_CAPS constant or a hook. */
function isComponentName(name: string): boolean {
  return /^[A-Z]/.test(name) && /[a-z]/.test(name);
}

/** Exported component names in a file. */
function declaredComponents(sourceFile: string): string[] {
  const sf = ts.createSourceFile(
    sourceFile,
    fs.readFileSync(sourceFile, 'utf-8'),
    ts.ScriptTarget.Latest,
    true,
  );
  const names: string[] = [];
  for (const stmt of sf.statements) {
    const exported = ts
      .getModifiers(stmt as ts.HasModifiers)
      ?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
    if (!exported) continue;
    if (ts.isFunctionDeclaration(stmt) && stmt.name) {
      names.push(stmt.name.text);
    } else if (ts.isVariableStatement(stmt)) {
      for (const d of stmt.declarationList.declarations) {
        if (ts.isIdentifier(d.name)) names.push(d.name.text);
      }
    }
  }
  return names.filter(isComponentName);
}

/**
 * Value exports of a barrel that re-export from a sibling file. Walks the AST,
 * so wrapped lists, `X as Y`, either quote style and `export *` all work.
 */
export function readBarrelExports(barrel: string): BarrelExport[] {
  const dir = path.dirname(barrel);
  const sf = ts.createSourceFile(
    barrel,
    fs.readFileSync(barrel, 'utf-8'),
    ts.ScriptTarget.Latest,
    true,
  );
  const exported: BarrelExport[] = [];
  for (const stmt of sf.statements) {
    if (
      !ts.isExportDeclaration(stmt) ||
      stmt.isTypeOnly ||
      !stmt.moduleSpecifier ||
      !ts.isStringLiteral(stmt.moduleSpecifier) ||
      !stmt.moduleSpecifier.text.startsWith('./')
    ) {
      continue;
    }
    const file = stmt.moduleSpecifier.text
      .replace(/^\.\//, '')
      .replace(/\.(js|tsx?)$/, '');
    const clause = stmt.exportClause;
    if (clause && ts.isNamedExports(clause)) {
      for (const el of clause.elements) {
        if (el.isTypeOnly || !isComponentName(el.name.text)) continue;
        exported.push({
          name: el.name.text,
          localName: (el.propertyName ?? el.name).text,
          file,
        });
      }
    } else if (!clause) {
      // `export *` re-exports everything, so read the component names from that file.
      const source = resolveSource(dir, file);
      if (!source) continue;
      for (const name of declaredComponents(source)) {
        exported.push({ name, localName: name, file });
      }
    }
  }
  return exported;
}

/**
 * Public components a folder exports besides its main one (PasswordInput in
 * input/, DropdownItemAction in dropdown/). The barrel is the public surface,
 * so it decides what counts: internals such as DropdownContext stay out.
 * Purpose comes from each component's JSDoc, so nothing is kept by hand.
 */
export function collectSubcomponents(
  componentsDir: string,
  slug: string,
  mainName: string,
): SubcomponentIndexItem[] | undefined {
  const dir = path.join(componentsDir, slug);
  const barrel = findFirstExisting([
    path.join(dir, 'index.ts'),
    path.join(dir, 'index.tsx'),
  ]);
  if (!barrel) return undefined;

  const subcomponents = readBarrelExports(barrel)
    .filter(({ name }) => name !== mainName)
    .map(({ name, localName, file }) => {
      const source = resolveSource(dir, file);
      const purpose = source ? readJsDoc(source, localName) : undefined;
      if (!purpose) {
        throw new Error(
          `No purpose for subcomponent "${name}": add a JSDoc description above its export in components/${slug}/${file}.tsx.`,
        );
      }
      return {
        name,
        purpose,
        exportName: name,
        implementationPath: `dist/components/${slug}/${file}.js`,
      };
    });
  return subcomponents.length ? subcomponents : undefined;
}
