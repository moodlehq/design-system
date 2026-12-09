/**
 * Rewrites the package version embedded in the generated agent guidance.
 *
 *   npx tsx scripts/bump-guidance-version.ts
 *
 * Run on the Release Please PR branch so llms.txt and docs/guidance/** point at
 * the version being released. This is a version-only rewrite of the committed
 * output of `npm run build-guidance`: it needs no network or ZeroHeight access
 * and never pulls unrelated documentation changes into the release PR (those
 * arrive via the weekly "Sync ZeroHeight design system docs" PR).
 */

import {
  existsSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = resolve('.');
const SEMVER = '\\d+\\.\\d+\\.\\d+(?:-[0-9A-Za-z.-]+)?';

/** Replace every versioned package reference that build-guidance emits. */
export function bumpVersion(text: string, version: string): string {
  return (
    text
      // `@moodlehq/design-system@x.y.z` (frontmatter, CDN and unpkg links).
      .replace(
        new RegExp(`(@moodlehq/design-system@)${SEMVER}`, 'g'),
        `$1${version}`,
      )
      // DTCG token link: `.../design-system/design-system-vx.y.z/tokens/...`.
      .replace(
        new RegExp(`(/design-system-v)${SEMVER}(?=/)`, 'g'),
        `$1${version}`,
      )
  );
}

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function main(): void {
  const version = (
    JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf-8')) as {
      version: string;
    }
  ).version;
  const files = [join(ROOT, 'llms.txt')];
  const guidance = join(ROOT, 'docs', 'guidance');
  if (existsSync(guidance)) {
    files.push(...walk(guidance).filter((f) => /\.(md|json)$/.test(f)));
  }
  let changed = 0;
  for (const file of files) {
    const before = readFileSync(file, 'utf-8');
    const after = bumpVersion(before, version);
    if (after !== before) {
      writeFileSync(file, after);
      changed++;
    }
  }
  console.log(`Set guidance version to ${version} in ${changed} file(s).`);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main();
}
