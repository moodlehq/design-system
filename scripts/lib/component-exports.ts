import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export interface ComponentExport {
  /** Exported component name, for example `RadioGroup`. */
  name: string;
  /** Source file (without extension) inside the component folder that defines it. */
  file: string;
}

/**
 * Public components a folder exports, read from its index.ts barrel. The barrel
 * is the public surface, so internals such as DropdownContext stay out.
 */
export function readBarrelExports(
  componentsDir: string,
  slug: string,
): ComponentExport[] {
  const dir = join(componentsDir, slug);
  const barrel = ['index.ts', 'index.tsx']
    .map((f) => join(dir, f))
    .find((f) => existsSync(f));
  if (!barrel) return [];

  const exported: ComponentExport[] = [];
  for (const line of readFileSync(barrel, 'utf-8').split('\n')) {
    // `export type { ... }` lines never match: the pattern needs `{` right after `export`.
    const named = line.match(/^export \{([^}]*)\} from '\.\/(\w+)\.js';/);
    if (named) {
      for (const name of named[1].split(',').map((n) => n.trim())) {
        if (/^[A-Z]/.test(name)) exported.push({ name, file: named[2] });
      }
      continue;
    }
    // `export *` re-exports everything, so read the component names from that file.
    const star = line.match(/^export \* from '\.\/(\w+)\.js';/);
    if (star) {
      const src = readFileSync(join(dir, `${star[1]}.tsx`), 'utf-8');
      for (const m of src.matchAll(/^export (?:const|function) ([A-Z]\w*)/gm)) {
        // Skip ALL_CAPS constants, which are exports but not components.
        if (/[a-z]/.test(m[1])) exported.push({ name: m[1], file: star[1] });
      }
    }
  }
  return exported;
}

/** "Radio group" -> "RadioGroup", "progress-bar" -> "ProgressBar". */
export function pascalCase(name: string): string {
  return name
    .trim()
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join('');
}

/**
 * The export a documented page describes inside a component folder, if it is
 * not the folder's main component. "Radio group" is RadioGroup, and "Password"
 * is PasswordInput (the page name plus the folder's name), so neither needs a
 * hand-kept mapping.
 */
export function pageExport(
  pageName: string,
  folder: string,
  exports: ComponentExport[],
): string | undefined {
  const page = pascalCase(pageName);
  const candidates = [page, `${page}${pascalCase(folder)}`];
  // The folder's own page (Radio, Input) describes the main component, not a part of it.
  if (page === pascalCase(folder)) return undefined;
  return exports.find((e) => candidates.includes(e.name))?.name;
}

/** Folder and export a documented page ships as, matched by export name. */
export function findPageExport(
  pageName: string,
  componentsDir: string,
): { folder: string; exportName: string } | undefined {
  for (const d of readdirSync(componentsDir, { withFileTypes: true })) {
    if (!d.isDirectory() || d.name.startsWith('_')) continue;
    const exportName = pageExport(
      pageName,
      d.name,
      readBarrelExports(componentsDir, d.name),
    );
    if (exportName) return { folder: d.name, exportName };
  }
  return undefined;
}
