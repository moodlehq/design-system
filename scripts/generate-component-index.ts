import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

interface ComponentIndexItem {
  name: string;
  slug: string;
  purpose: string;
  exportPath: string;
  implementationPath: string;
  storyPath?: string;
  testPath?: string;
  figmaPath?: string;
  cssPath?: string;
  subcomponents?: ComponentSubcomponentIndexItem[];
}

interface ComponentSubcomponentIndexItem {
  name: string;
  purpose: string;
  exportName: string;
  implementationPath: string;
  storyPath?: string;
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

const RESERVED_DIR_NAMES = new Set(['assets']);

const SUBCOMPONENTS: Record<string, ComponentSubcomponentIndexItem[]> = {
  input: [
    {
      name: 'PasswordInput',
      purpose:
        'Password-specific input with a built-in visibility toggle and shared form-field states.',
      exportName: 'PasswordInput',
      implementationPath: 'components/input/PasswordInput.tsx',
      storyPath: 'components/input/PasswordInput.stories.tsx',
    },
    {
      name: 'SearchInput',
      purpose:
        'Search field (<input type="search">) for finding or filtering content shown elsewhere, with a fixed magnifier, clear button, and debounced onDebouncedChange. Use instead of Input with a magnifier icon. If the user picks a row from a list that is saved with the form, use Combobox, not SearchInput. Pass landmark only for page- or site-level search.',
      exportName: 'SearchInput',
      implementationPath: 'components/input/SearchInput.tsx',
      storyPath: 'components/input/SearchInput.stories.tsx',
    },
  ],
  radio: [
    {
      name: 'RadioGroup',
      purpose:
        'Labelled form field for choosing exactly one of 2 to 5 options that stay in view: group label, required marker, info button, and supporting/error text, vertical or horizontal. Use Select for 6+ options, Checkbox for multiple, Switch for a single on/off setting, Choicebox when options need an icon or description.',
      exportName: 'RadioGroup',
      implementationPath: 'components/radio/RadioGroup.tsx',
      storyPath: 'components/radio/RadioGroup.stories.tsx',
    },
  ],
  dropdown: [
    {
      name: 'DropdownTrigger',
      purpose: 'Trigger button that opens/closes the menu panel.',
      exportName: 'DropdownTrigger',
      implementationPath: 'components/dropdown/DropdownTrigger.tsx',
      storyPath: 'components/dropdown/DropdownTrigger.stories.tsx',
    },
    {
      name: 'DropdownMenu',
      purpose: 'Menu container that hosts dropdown items.',
      exportName: 'DropdownMenu',
      implementationPath: 'components/dropdown/Dropdown.tsx',
    },
    {
      name: 'DropdownItemAction',
      purpose: 'Standard clickable action item (button or link behavior).',
      exportName: 'DropdownItemAction',
      implementationPath: 'components/dropdown/DropdownItemAction.tsx',
      storyPath: 'components/dropdown/DropdownItemAction.stories.tsx',
    },
    {
      name: 'DropdownItemSelect',
      purpose:
        'Single-select item with selected state (menuitemradio semantics).',
      exportName: 'DropdownItemSelect',
      implementationPath: 'components/dropdown/DropdownItemSelect.tsx',
      storyPath: 'components/dropdown/DropdownItemSelect.stories.tsx',
    },
    {
      name: 'DropdownItemMultiselect',
      purpose:
        'Multi-select item with checked state (menuitemcheckbox semantics).',
      exportName: 'DropdownItemMultiselect',
      implementationPath: 'components/dropdown/DropdownItemMultiselect.tsx',
      storyPath: 'components/dropdown/DropdownItemMultiselect.stories.tsx',
    },
    {
      name: 'DropdownItemExpandable',
      purpose: 'Item that opens a nested submenu.',
      exportName: 'DropdownItemExpandable',
      implementationPath: 'components/dropdown/DropdownItemExpandable.tsx',
      storyPath: 'components/dropdown/DropdownItemExpandable.stories.tsx',
    },
    {
      name: 'DropdownItemHeader',
      purpose: 'Non-interactive section heading within the menu.',
      exportName: 'DropdownItemHeader',
      implementationPath: 'components/dropdown/DropdownItemHeader.tsx',
      storyPath: 'components/dropdown/DropdownItemHeader.stories.tsx',
    },
    {
      name: 'DropdownItemDivider',
      purpose: 'Visual separator between groups of items.',
      exportName: 'DropdownItemDivider',
      implementationPath: 'components/dropdown/DropdownItemDivider.tsx',
      storyPath: 'components/dropdown/DropdownItemDivider.stories.tsx',
    },
    {
      name: 'DropdownItemCustom',
      purpose:
        'Wrapper for custom menu content when built-in item variants are not enough.',
      exportName: 'DropdownItemCustom',
      implementationPath: 'components/dropdown/DropdownItemCustom.tsx',
      storyPath: 'components/dropdown/DropdownItemCustom.stories.tsx',
    },
    {
      name: 'DropdownItemGroup',
      purpose: 'Semantic grouping container for related menu items.',
      exportName: 'DropdownItemGroup',
      implementationPath: 'components/dropdown/DropdownItemGroup.tsx',
      storyPath: 'components/dropdown/DropdownItemGroup.stories.tsx',
    },
  ],
};

// One-line "when to use" guidance per component, kept in sync with
// .github/instructions/component-index.instructions.md. Ships in the published
// package so agents that only install @moodlehq/design-system (without the source
// repo's instruction files) still get decision guidance, not just file paths.
const PURPOSES: Record<string, string> = {
  'activity-icon':
    'Activity/resource/file icon with semantic category styling.',
  alert:
    "Persistent, in-flow status message (info/success/warning/danger) that stays until dismissed or the user navigates away. Not for brief auto-dismissing confirmations (toast), single-field validation errors (use the field's invalidFeedback), or blocking messages that need confirmation (modal).",
  avatar: 'Circular user/entity identity display — photo or initials.',
  badge: 'Short status, metadata, or count labels.',
  'board-tile':
    'Frame for one block on the Flexible dashboard board: title, content slot, and, while editing, move and resize handles, a remove button, and an actions menu. Not a general page card, and not the board grid.',
  breadcrumb:
    'Hierarchical navigation path (2+ levels) with optional truncation and overflow support. Separators are CSS-only — never add separator elements or characters to item labels. The last item is always the current page (plain text, not a link). Not for unrelated top-level sections (tabs) or sequential pages (Pagination).',
  button: 'Primary and secondary actions.',
  checkbox:
    'Independent multi-select controls. No group wrapper is provided — see the Group story for consumer-supplied layout.',
  choicebox:
    'Single-select options as larger, card-style choices (icon + label + supporting text). Not interchangeable with Radio — use for options that benefit from extra visual weight or a supporting description.',
  'close-button': 'Icon-only dismiss action for temporary UI surfaces.',
  combobox:
    "Search field that opens a filterable list of options, so people can type to narrow the list and pick one value or several that are saved with the form. Supports server-fetched options (inputValue, onInputChange, loading, filterOptions) and person options with avatar, username, email and institution. Not for a short fixed list people can scan without typing (use Select), actions or view settings (use Dropdown), or finding content with no option to pick (use SearchInput). Never assemble one from an Input or SearchInput with a Dropdown menu beneath it, and don't build a separate user picker — a Combobox with person options is the user picker.",
  dropdown:
    'Composable trigger + menu container for action, select, expandable, and multiselect dropdown items.',
  'favourite-button': 'Icon button to mark/unmark items as favourites.',
  input:
    'Single-line text input with label, supporting text, and validation feedback for non-password text-like values that are saved with a form. Not for search — use SearchInput. Multi-line text uses Textarea.',
  link: 'Anchor element with variant and optional icon support.',
  modal:
    'Dialog over the page for one short, focused task: confirming an action, a small form, a choice or a message to acknowledge. The page behind is inert until people respond. Not for passive feedback (toast), short contextual help (popover), a task that needs the page usable (drawer) or multi-step work (full page).',
  'nav-pill': 'Compact pill-style navigation link for section switching.',
  pagination: 'Page navigation control.',
  'progress-bar': 'Visual progress indicator with status and label variants.',
  radio:
    'A single radio option (native radio input, label only). To ask one question with 2 to 5 options, use RadioGroup rather than laying out Radios by hand.',
  select:
    'Native <select> form field for picking one value from a short, fixed list. The value submits with the form — not Dropdown (actions/view settings), Combobox (type-to-filter or multi-select), or Choicebox (options with icon/description).',
  spinner:
    'Non-interactive loading indicator for waits of unknown length, with an always-present accessible label. Not ProgressBar (known total) or a skeleton (known layout).',
  switch: 'Binary toggle control for on/off settings.',
  tag: 'Compact removable or link token for labelling, categorising, or representing a selected value (person or otherwise). Nests Avatar and CloseButton rather than redrawing either.',
  textarea:
    "Multi-line plain-text input with label, placeholder, supporting text, character counter, and validation feedback. Not a rich text editor: for formatting, links, or media use Moodle's editor (not provided by MDS), and use Input for single-line values.",
  tooltip: 'Contextual label anchored to a trigger element.',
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

function collectComponent(slug: string): ComponentIndexItem | null {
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

  const story = findFirstExisting([
    path.join(dir, `${componentName}.stories.tsx`),
  ]);
  const test = findFirstExisting([path.join(dir, `${componentName}.test.tsx`)]);
  const figma = findFirstExisting([
    path.join(dir, `${componentName}.figma.ts`),
  ]);
  const css = findFirstExisting([path.join(dir, `${slug}.css`)]);

  const rel = (fullPath: string) => toPosix(path.relative(ROOT_DIR, fullPath));

  const purpose = PURPOSES[slug];
  if (!purpose) {
    throw new Error(
      `No purpose text defined for component "${slug}" in PURPOSES — add one in scripts/generate-component-index.ts.`,
    );
  }

  return {
    name: componentName,
    slug,
    purpose,
    exportPath: `@moodlehq/design-system/components/${slug}`,
    implementationPath: rel(implementation),
    storyPath: story ? rel(story) : undefined,
    testPath: test ? rel(test) : undefined,
    figmaPath: figma ? rel(figma) : undefined,
    cssPath: css ? rel(css) : undefined,
    subcomponents: SUBCOMPONENTS[slug],
  };
}

function buildIndex(): ComponentIndex {
  const entries = fs.readdirSync(COMPONENTS_DIR, { withFileTypes: true });

  const components = entries
    .filter(
      (entry) => entry.isDirectory() && !RESERVED_DIR_NAMES.has(entry.name),
    )
    .map((entry) => collectComponent(entry.name))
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
