import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { pageExport, readBarrelExports } from './lib/component-exports';
import {
  collectSubcomponents,
  findFirstExisting,
  readGuidance,
  readJsDoc,
  type SubcomponentIndexItem,
} from './lib/component-index';
import {
  builtFrom,
  readTokenNames,
  type BuiltFrom,
} from './lib/guidance-extras';

interface ComponentIndexItem {
  name: string;
  slug: string;
  purpose: string;
  exportPath: string;
  /** Declaration file inside the published package. */
  typesPath: string;
  /** Per-component guidance page inside the published package, when generated. */
  guidancePath?: string;
  /** Components the guidance says to use instead, and ones it is easily confused with. */
  useInstead?: string[];
  lookAlikes?: string[];
  /** MDS sub-components and semantic tokens used, derived from code and CSS. */
  builtFrom: BuiltFrom;
  /** Built JavaScript entry inside the published package. */
  implementationPath: string;
  /** Built component CSS inside the published package. */
  cssPath?: string;
  subcomponents?: SubcomponentIndexItem[];
}

interface ComponentIndex {
  generatedAt: string;
  sourceDir: string;
  componentCount: number;
  components: ComponentIndexItem[];
}

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(SCRIPT_DIR, '..');
const COMPONENTS_DIR = path.join(ROOT_DIR, 'components');
const OUTPUT_DIR = path.join(ROOT_DIR, 'dist');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'component-index.json');

const GUIDANCE_DIR = path.join(ROOT_DIR, 'docs', 'guidance', 'components');

const RESERVED_DIR_NAMES = new Set(['assets']);

function toPosix(filePath: string): string {
  return filePath.split(path.sep).join('/');
}

function titleCaseFromSlug(slug: string): string {
  return slug
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

/**
 * Guidance pages that describe one part of a folder, keyed by the export they
 * document. radio-group.md documents RadioGroup, and password.md documents
 * PasswordInput. Matched the same way build-guidance matches pages to exports.
 */
function partPages(slug: string): Map<string, string> {
  const out = new Map<string, string>();
  if (!fs.existsSync(GUIDANCE_DIR)) return out;
  const exports = readBarrelExports(COMPONENTS_DIR, slug);
  for (const file of fs.readdirSync(GUIDANCE_DIR)) {
    if (!file.endsWith('.md')) continue;
    const md = fs.readFileSync(path.join(GUIDANCE_DIR, file), 'utf-8');
    if (md.match(/^folder: (.+)$/m)?.[1] !== slug) continue;
    const component = md.match(/^component: (.+)$/m)?.[1];
    const exportName = component && pageExport(component, slug, exports);
    if (exportName) out.set(exportName, file.replace(/\.md$/, ''));
  }
  return out;
}

/** Links each part that has a guidance page of its own (RadioGroup) to it. */
function withGuidancePaths(
  slug: string,
  parts: SubcomponentIndexItem[] | undefined,
): SubcomponentIndexItem[] | undefined {
  if (!parts) return parts;
  const pages = partPages(slug);
  return parts.map((part) =>
    pages.has(part.name)
      ? {
          ...part,
          guidancePath: `dist/guidance/components/${pages.get(part.name)}.md`,
        }
      : part,
  );
}

function collectComponent(
  slug: string,
  allSlugs: string[],
  tokens: Map<string, string>,
): ComponentIndexItem | null {
  const dir = path.join(COMPONENTS_DIR, slug);
  if (!fs.statSync(dir).isDirectory()) {
    return null;
  }

  const componentName = titleCaseFromSlug(slug);
  const implementation = findFirstExisting([
    path.join(dir, `${componentName}.tsx`),
    path.join(dir, 'index.tsx'),
  ]);

  if (!implementation) {
    return null;
  }

  const css = findFirstExisting([path.join(dir, `${slug}.css`)]);

  // Purpose comes from the generated guidance, falling back to the component's
  // JSDoc, so a new component needs no hand-kept entry.
  const guidance = readGuidance(GUIDANCE_DIR, slug);
  const purpose = guidance?.intro ?? readJsDoc(implementation, componentName);
  if (!purpose) {
    throw new Error(
      `No purpose for component "${slug}": add a JSDoc description to ${componentName} or generate guidance (npm run build-guidance).`,
    );
  }

  return {
    name: componentName,
    slug,
    purpose,
    exportPath: `@moodlehq/design-system/components/${slug}`,
    typesPath: `dist/components/${slug}/index.d.ts`,
    guidancePath: guidance ? `dist/guidance/components/${slug}.md` : undefined,
    useInstead: guidance?.useInstead,
    lookAlikes: guidance?.lookAlikes,
    // Derived from code and CSS, never from ZeroHeight, whose token lists have drifted.
    builtFrom: builtFrom(slug, COMPONENTS_DIR, allSlugs, tokens),
    implementationPath: `dist/components/${slug}/index.js`,
    // Vite emits each component's CSS as index.css next to its index.js.
    cssPath: css ? `dist/components/${slug}/index.css` : undefined,
    subcomponents: withGuidancePaths(
      slug,
      collectSubcomponents(COMPONENTS_DIR, slug, componentName),
    ),
  };
}

function buildIndex(): ComponentIndex {
  const entries = fs.readdirSync(COMPONENTS_DIR, { withFileTypes: true });

  const slugs = entries
    .filter(
      (entry) => entry.isDirectory() && !RESERVED_DIR_NAMES.has(entry.name),
    )
    .map((entry) => entry.name);
  // Match build-guidance: `_`-prefixed folders (e.g. _internal) are not public components.
  const publicSlugs = slugs.filter((slug) => !slug.startsWith('_'));
  const tokens = readTokenNames(path.join(ROOT_DIR, 'tokens', 'css'));

  const components = slugs
    .map((slug) => collectComponent(slug, publicSlugs, tokens))
    .filter((value): value is ComponentIndexItem => value !== null)
    .sort((a, b) => a.slug.localeCompare(b.slug));

  return {
    generatedAt: new Date().toISOString(),
    sourceDir: toPosix(path.relative(ROOT_DIR, COMPONENTS_DIR)),
    componentCount: components.length,
    components,
  };
}

function main(): void {
  const index = buildIndex();
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(OUTPUT_FILE, `${JSON.stringify(index, null, 2)}\n`, 'utf-8');
  console.log(
    `Generated ${toPosix(path.relative(ROOT_DIR, OUTPUT_FILE))} (${index.componentCount} components)`,
  );
}

main();
