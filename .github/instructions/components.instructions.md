---
applyTo: 'components/**/*.{ts,tsx,css}'
---

# Components Instructions

## File structure

Each component lives in its own folder and must contain all six files:

```
components/<name>/
  ComponentName.tsx         # implementation
  component-name.css        # component-scoped styles using --mds-* tokens
  ComponentName.test.tsx    # Vitest unit tests
  ComponentName.stories.tsx # Storybook stories (also used for interaction/a11y tests)
  ComponentName.figma.ts    # Figma Code Connect template (see Code Connect section below)
  index.tsx                 # local barrel: export * from './ComponentName.js';
```

Add named and type exports to `components/index.tsx`:

```ts
export { Button } from './button/index.js';
export type { ButtonProps } from './button/index.js';
```

Relative imports of TypeScript modules must use an explicit `.js` extension (`./Button.js`, `../button/index.js`), even though the source file is `.tsx`. `vite-plugin-dts` copies specifiers into `dist/**/*.d.ts` verbatim, and consumers using `moduleResolution: node16`/`nodenext` cannot resolve extensionless ones. `tsconfig.json` uses `NodeNext` resolution, so `tsc` (and `npm run build`) rejects a missing extension. Asset imports (`.css`, `.svg`) and Code Connect `imports` snippet strings are unaffected.

Consumers can import from the package root or using a component subpath:

```ts
// Full package — includes all components
import { Button } from '@moodlehq/design-system';

// Subpath — JS only; pair with a one-time CSS import in the app
import { Button } from '@moodlehq/design-system/components/button';
import '@moodlehq/design-system/css';
```

Named re-exports (`export { Button }`) are the correct form — avoid `export { default as Button }` in barrel files. The build uses `preserveModules`, so each source file becomes its own stable output file. Selective loading is achieved at the URL level (only import what you need) rather than via a bundler tree-shaker.

## Code Connect

Every component must have a `ComponentName.figma.ts` template file that links the Figma component to the React implementation using [`@figma/code-connect`](https://github.com/figma/code-connect) v2. This file is not shipped in the package build — it exists only to publish prop mappings to Figma's Dev Mode.

Workflow for a new component:

1. Locate the Figma component node URL from the Moodle Design System file: https://www.figma.com/files/1539002666003113376/team/1542064100377724261/Moodle-Design-System
2. Call the Figma MCP `get_context_for_code_connect` tool with the node URL to get the Figma property structure.
3. Create `ComponentName.figma.ts` in the component folder. It is a template file, not a parsed React file:

```ts
// url=https://www.figma.com/design/<fileKey>/...?node-id=<nodeId>
// source=https://github.com/moodlehq/design-system/blob/main/components/<folder>/ComponentName.tsx
// component=ComponentName

import figma from 'figma';

const label = figma.selectedInstance.getString('Label');

const template = {
  id: 'ComponentName',
  imports: ["import { ComponentName } from './ComponentName';"],
  example: figma.code`<ComponentName${figma.helpers.react.renderProp('label', label)}/>`,
};

export default template;
```

4. Validate with `npx figma connect parse -f components/<folder>/ComponentName.figma.ts`. It needs no Figma token and prints the rendered template, so a missing branch is easy to spot.
5. Publish using the Figma MCP `add_code_connect_map` tool (or run `npx figma connect publish` manually).

This repo uses **template-based `.figma.ts` files** (Code Connect v2), not the parser-based `figma.connect()` API in `.figma.tsx` files. Do not add `.figma.tsx` files. `figma.config.json` only includes `components/**/*.figma.ts`, and `tsconfig.json` and `vite.config.ts` exclude them from type-checking and the build.

Template conventions:

- **The header comments are required.** `// url=`, `// source=` and `// component=` must be the first lines. Without one of them the CLI does not treat the file as a template.
- **One template file per Figma component node.** A node can only have one template, so every code component that shares a node lives in the same file. For example, `Input.figma.ts` covers `Input`, `PasswordInput` and `SearchInput`, which share one Figma node. It maps its `Type` property to the component name, nested layer and extra props, and sets `id` and `imports` from that, so its `component=` header names the primary component (`Input`). Name the file after the primary component, or after the node when files for the same component would collide (e.g. `DropdownItem` and `DropdownItemAction`).
- **Map first, branch last.** Map every Figma property to a prop with `getEnum` / `getBoolean` and render the result with `figma.helpers.react.renderProp`, so one template covers all variants. Only use an `if / else` when the output has a genuinely different shape (e.g. Alert's custom slot, which changes the snippet from self-closing to wrapping children) or a different component (e.g. `DropdownItem`). Never write one branch per combination of property values with the value hard-coded in each.
- **Interaction states with no code prop** (Hover, Pressed, Focus, Active) must not change the output. If you do branch, order branches most specific first: an `if / else if` chain takes the first match, so a branch that is a subset of an earlier one's conditions is unreachable (ESLint's `no-dupe-else-if` flags this).
- **Map a property to a prop, including flags and lookups.** `getEnum('Type', { Info: 'info', Success: 'success' })` gives `variant`. Flags use the same form: `getEnum('State', { Disabled: true })` renders ` disabled`. Lookups (one property driving several props, e.g. a category selecting an icon and its alt text) use one `getEnum` per prop over the same property.
- **Use the typed accessors:** `getString`, `getBoolean`, `getEnum`, `getInstanceSwap` and `findInstance` for nested instances. Mappings that produce a prop value must cover every Figma value. Flag mappings list only the value that sets the flag.
- Figma boolean props that are the inverse of a React prop (e.g. Figma `Show Label` → React `hideLabel`) use `getBoolean('Show Label', { true: false, false: true })`.
- `renderProp` omits a prop when its value is `undefined`, `''` or `false`, and renders `true` as a bare flag. `getEnum` returns `undefined` when no key matches, so an unmapped value drops the prop rather than failing. An optional string prop can map its absent case to `''` or leave it `undefined`. For elements use `figma.helpers.react.jsxElement('<i .../>')`, and for code identifiers such as `{buttonLabel}` use `figma.helpers.react.identifier('buttonLabel')`. Children and slots still need a separate branch.
- Derive state props (`invalid`, `disabled`, `readOnly`, `checked`) from the Figma property with `getEnum`, not from a hard-coded branch. Keep attribute order consistent: content props, then flags, then fixed props.
- Template files must stay standalone: Code Connect evaluates each file on its own, so do not import shared helpers or constants between `.figma.ts` files.
- Use a placeholder string (e.g. `'Error message'`) for text props that represent conditional feedback — do not hard-code real content.
- Do not add the old `// Branch per variant; no default, else first.` comment. It described the generated branch-per-variant output.
- When collapsing or changing a template, compare the rendered snippet before and after across every property combination. Differences should only be fixes to previously unreachable or fall-through branches.
- Run Prettier on new template files (`npm run format`) and `npx eslint components`.

### Drift check: Figma vs code

CI runs the drift check (`scripts/drift/check-drift.ts`) in its own `drift-check` job, after `lint-format-build`. The job reads the Code Connect parse output that job uploads, builds and serves Storybook from the PR, and compares ZeroHeight with `ZEROHEIGHT_MCP_URL`. Fork and Dependabot PRs get no secrets, so the ZeroHeight comparison prints a notice and is skipped without failing. The job writes the report to its run summary and keeps one comment on the PR up to date (fork and Dependabot PRs get only the summary), so findings and skipped comparisons can be read without opening the log. Locally, `npm run check-drift` runs the Figma vs code part. For each prop a template renders, it compares the string values Figma can send with the values the component's prop type accepts. It only looks at props typed as a string-literal union (variants, sizes, placements). Free text, booleans and props with no fixed list are skipped. Run it locally with `npm run check-drift`; the CI annotation names the component, prop and template file.

- **Error: "sends X, which the component does not accept".** The Code Connect snippet would generate code that does not type-check. Fix the mapped value in the `.figma.ts` template if Figma is right, or add the value to the prop type if the design is right (a new prop value is a feat, a removed one is breaking).
- **Warning: "accepts X, which the template never sends".** The component supports a value the design file has no option for. Add it to the `getEnum` mapping if Figma has the option. If the design genuinely has none, leave the warning; it does not fail CI. A value equal to the prop's destructuring default is not reported when the template leaves the prop off.
- **What it cannot see.** Values chosen through `getPropertyValue` branches, enums that pick the component (Input's `Type`) and props set inside nested elements are not read. Only the root element's literal attributes count. Keep mappings in `getEnum` + `renderProp` form (see above) so the check can read them.

#### Figma component sets (`--figma`)

The check above only sees what a template maps. `--figma` also reads each template's Figma component set and compares the variant options Figma really has with the options the template's `getEnum` calls map, so a variant a designer adds or renames is caught even when nobody touched the template. It needs a read-only Figma token (`file_content:read`) in `FIGMA_ACCESS_TOKEN`. Without it the comparison is skipped with a notice and the run still passes.

- **Error: "maps X, which Figma no longer has".** Figma renamed or removed the option, so Code Connect no longer matches it and shows no snippet. Update the key in the `getEnum` mapping to the new Figma name. Names are matched exactly, including case, as Code Connect matches them.
- **Error: "reads the Figma property X, which the component set no longer has".** The whole property was renamed or removed. Update the property name in `getEnum`, or remove the mapping.
- **Warning: "Figma has X, which the template never maps".** The design is ahead of the code. Add the option to the template and the component, or ask design whether it is intended. A toggle's "off" option (`No`, `false`, `None`) shows up here too, because the template leaves the prop off for it. Interaction states (`default`, `hover`, `focus`, `pressed`, `active` under a `State` property) are not reported, since code styles them with CSS.
- **Design-helper properties.** Some Figma properties exist to show a design and not to drive a prop, such as Pagination's "Total pages". List them in `scripts/drift/drift-ignore.json` as `{ "component", "property", "options" (optional), "reason" }`. The reason is required and shows in the report under "Ignored by design". An entry silences only the "never maps" warning, never the errors, and the check warns when an entry stops silencing anything so the file does not go stale. Add an entry only after agreeing with design that the property is a helper.
- **What it cannot see.** Enums read from a nested instance belong to another component set and are skipped. A node with no variants is skipped. `--figma-fixtures <file.json>` compares saved variant names instead of calling Figma, which is how the tests run.

#### ZeroHeight pages (`--zeroheight`)

`--zeroheight` reads each component's ZeroHeight page and compares what it says with the code. It needs read-only API credentials in `ZEROHEIGHT_CLIENT_ID` and `ZEROHEIGHT_ACCESS_TOKEN`. Without them the comparison is skipped with a notice and the run still passes. It only reads pages, so it never changes ZeroHeight, and the fix for every finding below is an edit in ZeroHeight or in the code. `--components Button,Tooltip` limits it to pages with those names (use the ZeroHeight page name, such as "Radio button"), which keeps the number of API calls down.

- **Error: "lists X, which the component does not accept".** The page's Variants section names a value the prop type rejects. Edit the page if the code is right. If the page is right, add the value to the prop type (a new value is a feat, a removed one is breaking).
- **Error: "says the default is X, but the component defaults to Y".** Correct the default on the page, or change the component's default.
- **Warning: "accepts X, which the page does not mention under Variants".** Add the value to the page's Variants section. It is a warning so that a new prop value does not block a PR before the docs are written.
- **Error: "links to the Storybook story X, which no stories file defines".** A Storybook link on the page uses an id that no longer exists, usually after a story title or export was renamed. Story ids come from the stories file `title` and export name (`Components/Radio/Radio` with `Default` is `components-radio-radio--default`). Update the link on the page, or restore the story.
- **Error: "names --mds-x, which is not a token or a component custom property".** The page mentions a `--mds-*` variable that is in neither `tokens/css/` nor a component stylesheet. Correct the name on the page. If the token should exist, request it at <https://design.moodle.com/>. Do not add it by hand, since tokens are generated.
- **What it cannot see.** It reads only props that have a subsection named after them under Variants (Variant, Size, Placement), written as code, bold or headings. Pages with no Variants section, such as Checkbox, and values written only in prose are not compared. A value that appears as a plain word in the section counts as documented.

#### Running the full check and reading the report

```bash
export FIGMA_ACCESS_TOKEN=...            # read-only
export ZEROHEIGHT_CLIENT_ID=...          # read-only API credentials
export ZEROHEIGHT_ACCESS_TOKEN=...
npm run check-drift -- --figma --zeroheight
```

Each comparison whose credentials are missing is skipped, and the others still run. Locally the findings are written to `scratch/drift-report.md` and the terminal shows only a summary and the file path. The report lists what was compared or skipped, then the errors and warnings grouped by check. `--report <path>` writes it elsewhere and `--no-report` skips it. In GitHub Actions the findings are printed as `::error` and `::warning` annotations on the PR instead, and no report file is written unless `--report` is given. Only errors fail the run.

## Composition pattern

**Simple components** (single host element, no internal structure): use flat props. Accept all content via named string props rather than `children`. This keeps the API explicit, ensures all text is explicitly caller-supplied, and is straightforward to document.

Two separate rules apply:

1. **Named props over `children`** — simple components do not render `children`; passing children will be silently ignored.
2. **No raw string literals** — named prop values must be caller-supplied (e.g. from `t()`) so the consuming app controls translation. Raw string literals hardcode English text in the component and bypass the i18n contract.

```tsx
// ✅ correct — named prop, caller supplies the translated string
<Button label={t('core:save')} variant="primary" />

// ❌ wrong — raw string literal as a named prop value, not translatable
<Button label="Save" variant="primary" />

// ❌ wrong — children are not rendered by simple components
<Button>Save</Button>
<Button>{t('core:save')}</Button>
```

**Compound components** (components with distinct named regions — e.g. a card with a header, body, and footer): export each sub-component as a named export from the component's barrel. Do not use dot-notation (`Card.Header`) — named exports are tree-shakeable and align with the existing barrel pattern.

```tsx
// components/card/index.tsx
export { Card } from './Card.js';
export { CardHeader } from './CardHeader.js';
export { CardBody } from './CardBody.js';

// Consumer
import { Card, CardHeader, CardBody } from '@moodlehq/design-system';
```

Each sub-component follows the same file structure rules as any other component and must have its own stories and tests.

## Group / multi-instance composition (Radio, Checkbox, NavPill)

Radio options that answer one question use `RadioGroup` (`components/radio/RadioGroup.tsx`), which Figma defines as its own form field. It renders each option as a `Radio` from an `options` array, shares one `name`, propagates `disabled`/`invalid`/`required` to every radio (an option can also set its own `disabled`), and owns the label row, supporting/error text, and option spacing. Don't hardcode spacing inside `Radio` or lay out loose `Radio`s by hand.

`Checkbox` and `NavPill` are single-instance components — neither ships a group wrapper, layout, or spacing. When multiple instances are rendered together (for example, a related checkbox set or a row of navigation pills), the consumer supplies the container and its layout direction (for example, a flex container with a `--mds-spacing-*` gap token). Do not add a new wrapper component or hardcode spacing inside `Checkbox`/`NavPill` to solve this — follow each component's stories for the reference pattern.

## Cross-axis sizing (Badge, Tag)

`Badge` and `Tag` are `display: inline-flex` and set `align-self: flex-start` in their own CSS, so each holds its own intrinsic (content + padding) height regardless of taller siblings — unlike the Checkbox/NavPill group pattern above, this is **not** left to the consumer. Without the guard, a flex container's default `align-items: stretch` would stretch a short `Badge`/`Tag` to match a taller sibling in the same row (e.g. next to a `Button`, or next to a `Tag` with more populated text lines). Keep this guard in both components' base rule; do not remove it or push the fix out to consumer markup.

## Breaking change guardrail

The following changes to a component's public API are breaking and must not be made without a major version bump:

| Change                                                     | Why it breaks                                                           |
| ---------------------------------------------------------- | ----------------------------------------------------------------------- |
| Removing or renaming a prop                                | Existing callers pass the old name and get no value                     |
| Narrowing a prop's type (e.g. `string` → `'a' \| 'b'`)     | Valid values callers already pass become type errors                    |
| Changing a prop's runtime behavior or default              | Callers relying on the old default get a different result silently      |
| Removing or renaming an export                             | Import statements in consumer code stop resolving                       |
| Changing the root element type (e.g. `<button>` → `<div>`) | Breaks CSS selectors, ARIA roles, and event forwarding in consumer apps |

Safe (non-breaking) changes: adding an optional prop with a default, widening a type, adding a new export, adding a value to `allowedVariants`.

Note: removing or renaming a value in the `allowedVariants` array is also breaking — consumers passing that value will silently fall back to the default variant instead of getting an error.

## Props interface

Extend React native HTML element interfaces, not third-party library types:

```ts
import type { ButtonHTMLAttributes } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: ButtonVariant; // use the union type; runtime validation still guards JS consumers
  size?: 'sm' | 'lg';
}
```

Use `interface`, not `type`, for props. Use `import type` for type-only imports.

### JSDoc on public exports

Descriptions on the component, its `*Props` interface, each prop and each exported variant/size/appearance union type ship in the `.d.ts` files, and `npm run build-guidance` reads them into the generated "Props" section of the component's guidance page. Write them for every new component:

- One-line `/** ... */` on the props interface and on each exported union type; list the allowed values when they are a small set (for example "`sm`, `md`, `lg` or `xl`").
- A `/** ... */` on every prop, saying what it does rather than restating its type. Defaults come from the destructuring in the component, which the generator reads, so don't repeat them in the description.
- Keep comments that explain internals as `//` so they stay out of the generated guidance.

## Runtime validation for constrained props

Props with a fixed set of allowed values must use runtime validation with an `allowedValues` array. Keep the public TypeScript API narrow (for example, union literals) for editor/type safety, and still resolve invalid runtime input to a safe default because external JavaScript consumers can pass any value.

Always pair the silent fallback with a development-mode warning so consumers are alerted without affecting production builds:

```ts
type ButtonVariant = 'primary' | 'secondary' | 'danger';
const allowedVariants: ButtonVariant[] = ['primary', 'secondary', 'danger'];

// In the component body:
if (
  import.meta.env.DEV &&
  variant &&
  !allowedVariants.includes(variant as ButtonVariant)
) {
  console.warn(
    `[MDS Button] Invalid variant "${variant}". Falling back to "primary". Allowed: ${allowedVariants.join(', ')}`,
  );
}

const resolvedVariant =
  variant && allowedVariants.includes(variant as ButtonVariant)
    ? variant
    : 'primary'; // fallback to default
```

The `import.meta.env.DEV` guard ensures the warning is tree-shaken from production builds. Adapt the component name and prop name in the warning message for each component.

## Class composition

Build `className` as an array and join with a space. Always include the `mds-*` hook first, then any consumer-provided `className` last.

For components built on a Bootstrap base class (e.g. `btn`): include the Bootstrap base class after `mds-*`, then Bootstrap modifier classes (e.g. `btn-primary`). Both the `mds-*` and Bootstrap classes are required in this case — Bootstrap provides the base styles, `mds-*` is the hook for MDS token overrides.

For components not built on Bootstrap: the `mds-*` hook is still required; omit Bootstrap classes entirely.

**Apply an `mds-*` hook class to every element that has component-scoped CSS rules**, not just the root. This allows consumers and the CSS to target any element directly without relying on descendant selectors alone. For example, a component with a wrapper, an input, a label, and a feedback element should apply `mds-radio`, `mds-radio-input`, `mds-radio-label`, and `mds-radio-feedback` respectively. Bootstrap classes are applied alongside the `mds-*` hooks where needed for base styling.

```tsx
// Example: component with Bootstrap base
const classes = ['mds-btn', 'btn', `btn-${resolvedVariant}`];
if (size) classes.push(`btn-${size}`);
if (className) classes.push(className);

return (
  <button className={classes.join(' ')} type={type} {...props}>
    {label}
  </button>
);
```

Spread `...props` last so consumers can pass `aria-*`, `data-*`, event handlers, and other native attributes through without explicit forwarding.

## Ref forwarding

Any component that renders a native focusable element (`<input>`, `<button>`, `<textarea>`, `<select>`, `<a>`) must use `forwardRef` so that form libraries (React Hook Form, Formik) and consumers that need programmatic focus management can access the underlying DOM node.

```tsx
import { forwardRef } from 'react';

export const Radio = forwardRef<HTMLInputElement, RadioProps>(
  ({ label, ...props }, ref) => <input ref={ref} type="radio" {...props} />,
);
Radio.displayName = 'Radio'; // required — forwardRef components lose their inferred name
```

Always set `ComponentName.displayName` explicitly. Without it the component appears as `ForwardRef` in React DevTools and error messages.

## Internationalisation

Moodle is available in 100+ languages and supports RTL scripts (Arabic, Hebrew, Farsi, etc.). All components must be i18n-ready without coupling to any i18n library.

**Strings:** Never hardcode user-facing text inside a component. Every visible string — labels, accessible names, placeholders, tooltips — must be accepted as a prop. The caller is responsible for translation.

**No English defaults.** Don't give a user-facing string prop a default value (e.g. `dismissAriaLabel = 'Dismiss alert'`) — it ships English to every locale whenever a caller forgets the prop, with no warning. Make the prop required instead, even if it's only rendered in some configurations (e.g. the dismiss label when `isDismissible` is true), so it's never missing when that configuration is switched on. The same applies to label-formatter functions. See `PasswordInput` and `SearchInput` for the pattern.

```tsx
// ✅ correct
<Button label={t('core:save')} />;

// ❌ wrong
return <button>Save</button>;
```

**CSS logical properties:** Use logical properties instead of physical directional ones so layout mirrors correctly under RTL without extra CSS.

| Avoid                                    | Use instead                                   |
| ---------------------------------------- | --------------------------------------------- |
| `margin-left` / `margin-right`           | `margin-inline-start` / `margin-inline-end`   |
| `padding-left` / `padding-right`         | `padding-inline-start` / `padding-inline-end` |
| `left` / `right` (positioning)           | `inset-inline-start` / `inset-inline-end`     |
| `border-left` / `border-right`           | `border-inline-start` / `border-inline-end`   |
| `text-align: left` / `text-align: right` | `text-align: start` / `text-align: end`       |

Direction-neutral properties (`top`, `bottom`, `height`, `width`, `margin-top`, `padding-top`, etc.) do not need changing.

**`[dir='rtl']` override pattern:** Some properties have no logical-property equivalent — `transform` (translation/scale on the inline axis), `animation-name`, and gradient direction in `background-image` (e.g. `linear-gradient` angle). For these, add an explicit `[dir='rtl'] .mds-component` rule immediately after the LTR rule rather than duplicating the whole ruleset.

```css
.mds-link[class]:hover:not(:focus-visible) .mds-link__icon:last-child {
  transform: translateX(calc(-1 * var(--mds-spacing-xxs)));
}

[dir='rtl']
  .mds-link[class]:hover:not(:focus-visible)
  .mds-link__icon:last-child {
  transform: translateX(var(--mds-spacing-xxs));
}
```

Reference implementations for each override category:

- **`Link`** (`components/link/link.css`) — mirrors icon `transform: translateX(...)` slide direction.
- **`Pagination`** (`components/pagination/pagination.css`) — flips chevron icons with `transform: scaleX(-1)`.
- **`ProgressBar`** (`components/progress-bar/progress-bar.css`) — reverses striped `linear-gradient` angle and swaps `animation-name` to an RTL-mirrored `@keyframes`.

**`dir` attribute:** No explicit forwarding needed — writing direction is inherited from the document or nearest ancestor. Because `...props` is always spread on the host element, consumers can pass `dir` directly if needed.

**Locale-aware formatting:** This library is presentation-only and does not format dates, numbers, or currency. Components accept pre-formatted strings; locale-aware formatting is the consumer's responsibility.

## Accessibility wiring for feedback/description elements

When a component renders a visible helper or error message alongside an input, link them with `aria-describedby` so screen readers announce the message when the field receives focus.

- Generate a stable ID for the message element derived from the input's ID (e.g. `${id}-feedback`).
- Set `aria-describedby` on the input pointing to that ID.
- Only generate the feedback ID and render the element when the message will actually be displayed — do not leave empty elements with IDs in the DOM.

```tsx
const feedbackId = invalid && invalidFeedback ? `${id}-feedback` : undefined;

<input aria-describedby={feedbackId} ... />
{feedbackId && (
  <div id={feedbackId}>{invalidFeedback}</div>
)}
```

**Native validation:** a component that cancels the `invalid` event (to show its own message instead of the browser bubble) also stops the browser focusing the first invalid control on submit. Call `useSubmitAttemptTracking()` in the component and `focusFirstInvalidOnSubmit(event.currentTarget)` in its `invalid` handler (`components/_internal/validation.ts`), as `BaseInput` and `RadioGroup` do. Focus then moves on a failed submit only, never on blur validation or a programmatic `checkValidity()`.

## Overlay / portaled component pattern

Components that open a floating surface (menus, dropdowns, tooltips, popovers) must use [`@floating-ui/react`](https://floating-ui.com/docs/react) for positioning, portal rendering, and keyboard interaction. Do not reimplement these manually.

### Layer order (z-index)

There are no z-index tokens and none are planned, so overlays use hand-picked values on Bootstrap's scale. Keep to this order so a layer opened from another stays on top:

| Layer               | z-index |
| ------------------- | ------- |
| Modal (and overlay) | 1055    |
| Dropdown menu       | 1060    |
| Popover             | 1070    |
| Tooltip             | 1080    |

Only the topmost layer reacts to Esc. A layer that opens above another (Tooltip above Modal) must stop the key reaching the layer beneath it.

### Required hooks and wrappers

| Concern                                                 | Hook / wrapper                                                               |
| ------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Floating position + auto-update                         | `useFloating` + `autoUpdate` with `flip()`, `shift()`, `offset()` middleware |
| Portal (avoids overflow clipping)                       | `FloatingPortal` wrapping the menu surface                                   |
| Focus trapping inside the surface                       | `FloatingFocusManager` wrapping the menu content                             |
| List registration (enables arrow-key nav and typeahead) | `FloatingList` on the menu, `useListItem` in each item                       |
| Open/close on trigger click                             | `useClick`                                                                   |
| Close on outside click or Escape                        | `useDismiss`                                                                 |
| Arrow-key navigation                                    | `useListNavigation` with a `listRef` and `activeIndex` state                 |
| Character typeahead                                     | `useTypeahead` with a `listContentRef` (array of item labels)                |
| Merge all interaction prop getters                      | `useInteractions`                                                            |

Use `useInteractions` to merge `getReferenceProps`, `getFloatingProps`, and `getItemProps` before spreading onto the trigger, menu surface, and items respectively.

### Context for nested surfaces

When a component owns a floating context that its children need (e.g. items need `getItemProps` and `activeIndex`), export a React context from the orchestrating component. Name it `<ComponentName>Context` and export a `use<ComponentName>Context` hook that returns a safe passthrough fallback when called outside the provider — this allows items to work in isolation in unit tests and standalone stories without throwing.

```tsx
// Provide in the orchestrating component (e.g. Dropdown)
export const DropdownContext = createContext<DropdownContextValue | null>(null);

const fallbackCtx: DropdownContextValue = {
  getItemProps: (p) => (p as Record<string, unknown>) ?? {},
  activeIndex: null,
};

export function useDropdownContext(): DropdownContextValue {
  return useContext(DropdownContext) ?? fallbackCtx;
}
```

For nested floating surfaces (e.g. an expandable item that opens a submenu), create a second independent `useFloating` + `useListNavigation` instance inside the item. Use the exported context to re-provide a new `DropdownContext` value scoped to the submenu's own `getItemProps` and `activeIndex`. Both the parent menu and submenus use `FloatingPortal` to avoid clipping at any nesting level.

### Keyboard interaction requirements

Any component using `useListNavigation` must satisfy the WAI-ARIA `menu` keyboard contract:

- **Arrow Up / Down** — move focus between items (handled by `useListNavigation`).
- **Home / End** — jump to first / last item (set `loop: false` unless the design calls for wraparound).
- **Character keys** — focus the nearest matching item (handled by `useTypeahead`).
- **Escape** — close the menu and return focus to the trigger (handled by `useDismiss`).
- **Enter / Space** — activate the focused item (default button/anchor behaviour; no extra wiring needed).
- **Right Arrow / Left Arrow** — for expandable items that open a submenu: Right opens the submenu and moves focus into it; Left closes the submenu and returns focus to the parent trigger item. Wire this in the item's `onKeyDown` handler.

**Exception: Combobox.** Combobox uses `useListNavigation` with `virtual: true` but is not a menu. DOM focus stays in the text box while the list is open, so typing filters the list and Home / End move the text cursor. It deliberately has no `useTypeahead`, no Home / End item jumps and no `FloatingFocusManager`; Escape closes the list but focus never left the input. The listbox follows the WAI-ARIA combobox pattern (`aria-activedescendant`, `aria-selected` on the highlighted row only, no `aria-multiselectable`). Do not "fix" it to match the menu contract above.

### Placement prop convention

Floating components that accept a `placement` prop must type it as `Placement` imported from `@floating-ui/react` (re-export from `@floating-ui/core`). Always apply `flip()` and `shift()` middleware so the surface repositions automatically when it would overflow the viewport.

```tsx
import type { Placement } from '@floating-ui/react';

interface DropdownItemExpandableProps {
  /** Floating UI placement for the submenu. Defaults to 'right-start'.
   *  flip() and shift() are applied, so edge-constrained submenus reposition automatically. */
  placement?: Placement;
}
```

## Agent guardrails

**Do not remove or rename exports from `components/index.tsx`.** Every named export is part of the public API — removing one is a breaking change with no compile-time error in the library build (story/test files are excluded from `tsconfig.json`). Only add exports; never remove or rename without an explicit breaking-change task.

**Do not add icon, image, or asset packages.** Use SVG/image assets provided directly by Figma MCP (`get_design_context`, `get_screenshot`). Adding new packages for icons or images is not permitted.

**For simple single-color icons, prefer `mask-image` over `background-image`.** Use `mask-image`/`-webkit-mask-image` with `background-color` (or `currentColor`) so icon colour follows tokens and state styles. Use `background-image` for multi-colour artwork, gradients, or photo-like assets.

## CSS styling

Colocate styles in `component-name.css` (lowercase kebab-case filename, e.g. `button.css` not `Button.css`). Use `--mds-*` CSS custom properties exclusively — no hardcoded colors, spacing, or typography values.

When a matching `--mds-*` token exists, use the token directly with no fallback literal in `var(...)` (for example, use `var(--mds-spacing-xs)`, not `var(--mds-spacing-xs, 0.5rem)`). Fallback literals are only acceptable when no token exists yet and a temporary value is explicitly approved by maintainers.

**Figma-fixed values stay hard-coded.** When Figma defines a dimension as a fixed value (not bound to a variable), keep the literal and add a comment saying so. Do not swap it for a token that merely resolves to the same number — tokens must reflect what Figma actually binds, not what matches numerically. A commented Figma-fixed value satisfies the "no hard-coded values" rule.

```css
.mds-alert-icon-wrap {
  inline-size: 20px; /* Figma defines icon frame as fixed 20x20. */
  block-size: 20px; /* Figma defines icon frame as fixed 20x20. */
}
```

Component styles layer on top of Bootstrap CSS classes. The JSX applies both the Bootstrap base class (e.g. `.btn`) and the `mds-*` hook, so CSS rules target both together to control specificity:

**Three selector levels are used — pick the right one for the job:**

```css
/* 1. Base: .mds-btn.btn (double-class, specificity 0,2,0)
      Overrides Bootstrap's single-class .btn rules */
.mds-btn.btn {
  background-color: var(--mds-bg-interactive-primary-default);
  border-radius: var(--mds-border-radius-lg);
  padding: var(--mds-spacing-xs) var(--mds-spacing-sm);
  font-size: var(--mds-font-size-paragraph-default);
}

/* 2. Variant: .mds-btn.btn-{variant} (double-class, same specificity as base)
      Wins over the base rule by cascade order — placed after it in the file */
.mds-btn.btn-danger {
  background-color: var(--mds-bg-interactive-danger-default);
}

/* 3. State on variant: .mds-btn.btn.btn-{variant}:pseudo (triple-class, specificity 0,3,0)
      Needed when the state rule must beat both the base and the variant rule */
.mds-btn.btn.btn-danger:disabled {
  background-color: var(--mds-bg-interactive-danger-disabled);
}
```

Never use `!important` — always resolve conflicts through specificity or cascade order.

Token naming follows `--mds-{category}-{subcategory}-{modifier}` — for example `--mds-bg-interactive-primary-default`, `--mds-spacing-xs`, `--mds-font-size-paragraph-default`. See `tokens/css/` for the full set.

## Focus ring pattern

All MDS components must use `outline` + `outline-offset` for focus rings — **not** `box-shadow` or `border**`. This is a deliberate, documented divergence from Bootstrap's default focus ring pattern and Figma handoff data.

**Do not use `box-shadow` or `border` to implement focus rings. Only `outline` + `outline-offset` are permitted.**

**Why:** `box-shadow` and `border` are suppressed or recolored inconsistently by browsers in Windows Forced Colors / High Contrast mode — the ring can vanish or become invisible, which is a direct WCAG 2.4.11 (Focus Appearance, AA) and 1.4.11 (Non-text Contrast) failure. `outline` is preserved by the browser and automatically recoloured to the system `Highlight` colour, so compliance is achieved with no extra `@media` block.

**Required pattern for every component:**

```css
.mds-component:focus {
  /* Reset Bootstrap's :focus box-shadow */
  box-shadow: none;
  outline: none;
}
.mds-component:focus-visible {
  outline: var(--mds-stroke-weight-md) solid var(--mds-focus-default);
  outline-offset: var(--mds-spacing-offset);
  box-shadow: none;
}
```

For components with an error/invalid state, use the danger border token for the ring colour:

```css
.mds-component.is-invalid:focus-visible {
  outline: var(--mds-stroke-weight-md) solid var(--mds-border-feedback-danger);
  outline-offset: var(--mds-spacing-offset);
  box-shadow: none;
}
```

**Guardrails:**

- Do not use `box-shadow` or `border` to implement focus rings. The double-layer shadow pattern (`0 0 0 Xpx surface-colour, 0 0 0 Ypx focus-colour`) is Bootstrap's approach and must not be reintroduced. Figma handoff data may also suggest border-based focus rings — these must not be used.
- Do not suppress `outline` on `:focus-visible` — setting `outline: none` on this selector removes the ring entirely.
- The `box-shadow: none` reset on `:focus-visible` is required to neutralise any Bootstrap shadow that may be applied by the `:focus` cascade.
