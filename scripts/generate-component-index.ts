import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { pageExport, readBarrelExports } from './lib/component-exports';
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
  subcomponents?: ComponentSubcomponentIndexItem[];
}

interface ComponentSubcomponentIndexItem {
  name: string;
  purpose: string;
  exportName: string;
  /** Guidance page for this part, when it has one of its own (RadioGroup). */
  guidancePath?: string;
  implementationPath: string;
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

function findFirstExisting(filePaths: string[]): string | undefined {
  return filePaths.find((filePath) => fs.existsSync(filePath));
}

interface GuidanceInfo {
  intro?: string;
  useInstead?: string[];
  lookAlikes?: string[];
}

/**
 * Reads the generated guidance (docs/guidance) for a component. The intro comes
 * from the page; useInstead and lookAlikes from the structured rules.json
 * sidecar, so nothing is scraped from rendered prose.
 */
function readGuidance(slug: string): GuidanceInfo | undefined {
  const file = path.join(GUIDANCE_DIR, `${slug}.md`);
  if (!fs.existsSync(file)) return undefined;
  const md = fs.readFileSync(file, 'utf-8');
  const intro = md.match(/^# .+\n\n(?!#)(.+)\n/m)?.[1]?.trim();
  const rulesFile = path.join(GUIDANCE_DIR, `${slug}.rules.json`);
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
function readJsDoc(file: string, name: string): string | undefined {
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
    if (md.match(/^slug: (.+)$/m)?.[1] !== slug) continue;
    const component = md.match(/^component: (.+)$/m)?.[1];
    const exportName = component && pageExport(component, slug, exports);
    if (exportName) out.set(exportName, file.replace(/\.md$/, ''));
  }
  return out;
}

/**
 * Public components a folder exports besides its main one (PasswordInput in
 * input/, DropdownItemAction in dropdown/). The barrel is the public surface,
 * so it decides what counts: internals such as DropdownContext stay out.
 * Purpose comes from each component's JSDoc, so nothing is kept by hand.
 */
function collectSubcomponents(
  slug: string,
  mainName: string,
): ComponentSubcomponentIndexItem[] | undefined {
  const dir = path.join(COMPONENTS_DIR, slug);
  const exported = readBarrelExports(COMPONENTS_DIR, slug);
  const pages = partPages(slug);

  const subcomponents = exported
    .filter(({ name }) => name !== mainName)
    .map(({ name, file }) => {
      const purpose = readJsDoc(path.join(dir, `${file}.tsx`), name);
      if (!purpose) {
        throw new Error(
          `No purpose for subcomponent "${name}": add a JSDoc description above its export in components/${slug}/${file}.tsx.`,
        );
      }
      return {
        name,
        purpose,
        exportName: name,
        guidancePath: pages.has(name)
          ? `dist/guidance/components/${pages.get(name)}.md`
          : undefined,
        implementationPath: `dist/components/${slug}/${file}.js`,
      };
    });
  return subcomponents.length ? subcomponents : undefined;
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
  const guidance = readGuidance(slug);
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
    subcomponents: collectSubcomponents(slug, componentName),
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
