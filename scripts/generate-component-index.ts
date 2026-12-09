import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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

const SUBCOMPONENTS: Record<string, ComponentSubcomponentIndexItem[]> = {
  input: [
    {
      name: 'PasswordInput',
      purpose:
        'Password-specific input with a built-in visibility toggle and shared form-field states.',
      exportName: 'PasswordInput',
      implementationPath: 'dist/input/PasswordInput.js',
    },
    {
      name: 'SearchInput',
      purpose:
        'Search field (<input type="search">) for finding or filtering content shown elsewhere, with a fixed magnifier, clear button, and debounced onDebouncedChange. Use instead of Input with a magnifier icon. If the user picks a row from a list that is saved with the form, use Combobox, not SearchInput. Pass landmark only for page- or site-level search.',
      exportName: 'SearchInput',
      implementationPath: 'dist/input/SearchInput.js',
    },
  ],
  radio: [
    {
      name: 'RadioGroup',
      purpose:
        'Labelled form field for choosing exactly one of 2 to 5 options that stay in view: group label, required marker, info button, and supporting/error text, vertical or horizontal. Use Select for 6+ options, Checkbox for multiple, Switch for a single on/off setting, Choicebox when options need an icon or description.',
      exportName: 'RadioGroup',
      implementationPath: 'dist/radio/RadioGroup.js',
    },
  ],
  dropdown: [
    {
      name: 'DropdownTrigger',
      purpose: 'Trigger button that opens/closes the menu panel.',
      exportName: 'DropdownTrigger',
      implementationPath: 'dist/dropdown/DropdownTrigger.js',
    },
    {
      name: 'DropdownMenu',
      purpose: 'Menu container that hosts dropdown items.',
      exportName: 'DropdownMenu',
      implementationPath: 'dist/dropdown/Dropdown.js',
    },
    {
      name: 'DropdownItemAction',
      purpose: 'Standard clickable action item (button or link behavior).',
      exportName: 'DropdownItemAction',
      implementationPath: 'dist/dropdown/DropdownItemAction.js',
    },
    {
      name: 'DropdownItemSelect',
      purpose:
        'Single-select item with selected state (menuitemradio semantics).',
      exportName: 'DropdownItemSelect',
      implementationPath: 'dist/dropdown/DropdownItemSelect.js',
    },
    {
      name: 'DropdownItemMultiselect',
      purpose:
        'Multi-select item with checked state (menuitemcheckbox semantics).',
      exportName: 'DropdownItemMultiselect',
      implementationPath: 'dist/dropdown/DropdownItemMultiselect.js',
    },
    {
      name: 'DropdownItemExpandable',
      purpose: 'Item that opens a nested submenu.',
      exportName: 'DropdownItemExpandable',
      implementationPath: 'dist/dropdown/DropdownItemExpandable.js',
    },
    {
      name: 'DropdownItemHeader',
      purpose: 'Non-interactive section heading within the menu.',
      exportName: 'DropdownItemHeader',
      implementationPath: 'dist/dropdown/DropdownItemHeader.js',
    },
    {
      name: 'DropdownItemDivider',
      purpose: 'Visual separator between groups of items.',
      exportName: 'DropdownItemDivider',
      implementationPath: 'dist/dropdown/DropdownItemDivider.js',
    },
    {
      name: 'DropdownItemCustom',
      purpose:
        'Wrapper for custom menu content when built-in item variants are not enough.',
      exportName: 'DropdownItemCustom',
      implementationPath: 'dist/dropdown/DropdownItemCustom.js',
    },
    {
      name: 'DropdownItemGroup',
      purpose: 'Semantic grouping container for related menu items.',
      exportName: 'DropdownItemGroup',
      implementationPath: 'dist/dropdown/DropdownItemGroup.js',
    },
  ],
};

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
    subcomponents: SUBCOMPONENTS[slug],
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
