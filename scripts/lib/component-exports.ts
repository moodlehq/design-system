import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import {
  findFirstExisting,
  readBarrelExports as readBarrelFile,
} from './component-index';

export interface ComponentExport {
  /** Exported component name, for example `RadioGroup`. */
  name: string;
  /** Source file (without extension) inside the component folder that defines it. */
  file: string;
}

// The scripts are one-shot and never edit a barrel mid-run. Without this,
// matching every page to its exports re-reads every barrel once per page.
const barrelCache = new Map<string, ComponentExport[]>();

/**
 * Public components a folder exports, read from its index.ts barrel. The barrel
 * is the public surface, so internals such as DropdownContext stay out.
 */
export function readBarrelExports(
  componentsDir: string,
  slug: string,
): ComponentExport[] {
  const dir = join(componentsDir, slug);
  const cached = barrelCache.get(dir);
  if (cached) return cached;
  const exports = readFolderExports(dir);
  barrelCache.set(dir, exports);
  return exports;
}

function readFolderExports(dir: string): ComponentExport[] {
  const barrel = findFirstExisting([
    join(dir, 'index.ts'),
    join(dir, 'index.tsx'),
  ]);
  if (!barrel) return [];
  return readBarrelFile(barrel).map(({ name, file }) => ({ name, file }));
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
