---
component: Password
slug: input
package: "@moodlehq/design-system@5.6.0"
status: Ready
source: https://design.moodle.com/98292f05f/v/latest/p/004fcf-password
import: @moodlehq/design-system/components/input
types: dist/components/input/index.d.ts
builtFrom:
  components:
    - button
    - close-button
    - tooltip
  tokens:
    - --mds-bg-surface-default
    - --mds-bg-surface-strong
    - --mds-border-interactive-danger-default
    - --mds-border-interactive-primary-default
    - --mds-border-interactive-secondary-default
    - --mds-border-interactive-secondary-disabled
    - --mds-border-radius-md
    - --mds-focus-danger
    - --mds-focus-default
    - --mds-font-family-base
    - --mds-font-size-paragraph-default
    - --mds-font-size-paragraph-small
    - --mds-font-weight-bold
    - --mds-font-weight-medium
    - --mds-font-weight-regular
    - --mds-icons-xs
    - --mds-letter-spacing-default
    - --mds-line-height-paragraph-default
    - --mds-line-height-paragraph-small
    - --mds-line-height-paragraph-xs
    - --mds-spacing-sm
    - --mds-spacing-xs
    - --mds-spacing-xxs
    - --mds-stroke-weight-md
    - --mds-stroke-weight-sm
    - --mds-text-danger
    - --mds-text-default
    - --mds-text-muted
    - --mds-text-subtle
---

<!-- Generated from ZeroHeight by npm run build-guidance. Do not edit. -->

# Password

Use Password when someone needs to enter a sensitive value, like an account password, that should stay hidden by default but can be checked before submitting.

## Accessibility

- Keyboard:
  - `Tab`: Moves focus to the field, then to the toggle button.
  - `Shift + Tab`: Moves focus to the previous interactive element.
  - `Space` / `Enter` on toggle button: Switches the value between hidden and visible, without moving focus away from the field.
- Role: Not documented
- Required attributes: Not documented
- Announced: Not documented
- Focus: Not documented

## Props

Generated from the component TypeScript types, not from ZeroHeight. Inherited HTML attributes are not listed.

### BaseInputProps

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` |  | Visible label text. Must be a caller-supplied translated string. |
| `hideLabel` | `boolean` | `false` | Hides the label visually while keeping it as the accessible name. |
| `invalid` | `boolean` | `false` | Marks the field as invalid. Native constraint-validation failures also mark it invalid unless `suppressNativeInvalid` is set. Ignored while the field is disabled or read-only. |
| `invalidFeedback` | `string` |  | Error text shown below the field while it is invalid. Falls back to the browser's validation message when omitted. |
| `supportingText` | `string` |  | Helper text shown below the field while it is not showing an error. |
| `infoTooltipLabel` | `string` |  | Tooltip text for an info button beside the label. Omit to hide the button. |
| `inputType` | `InputHTMLAttributes<HTMLInputElement>['type']` | `'text'` | Native `type` of the underlying `<input>`. |
| `startIcon` | `IconElement` |  | Icon shown at the start of the field. Must be an `<i>` or `<svg>` element. |
| `trailingAction` | `ReactNode` |  | Control rendered at the end of the field, such as a clear or show-password button. |
| `suppressNativeInvalid` | `boolean` | `false` | When true, native constraint-validation failures (e.g. `pattern`, `required`) don't drive the invalid state — only the `invalid` prop does. Lets consumers (e.g. SearchInput's "invalid only while Empty" rule) gate ALL invalid sources consistently, since native validation attrs pass straight through `...props` to the native `<input>` outside any consumer-level gate. |
| `wrapperProps` | `Pick< HTMLAttributes<HTMLDivElement>, 'role' \| 'aria-label' \| 'aria-labelledby' >` |  | Attributes for the root wrapper rather than the native `<input>` (which receives `...props`). Lets consumers such as SearchInput turn the root into a landmark without adding an extra element around the field. |
| `fieldWrapperRef` | `Ref<HTMLDivElement>` |  | Ref to the field wrapper (the bordered box around the start icon, input and trailing action). Lets consumers such as Combobox anchor a floating surface to the whole field rather than just the native `<input>`. |
| `wrapField` | `(input: ReactElement) => ReactNode` |  | Wraps the native `<input>` inside the field wrapper, between the start icon and the trailing action. Lets consumers such as Combobox render chosen values as siblings of the input within one wrapping flex row. |
| `inputRequired` | `boolean` |  | Overrides the native `required` attribute on the `<input>` without changing the required asterisk, which follows `required`. Lets consumers such as Combobox keep the field marked required visually while only enforcing it natively when no value has been chosen. |

### InputProps

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `type` | `InputType` |  | Restricts input type to design-system-supported non-password text-like types. |

Allowed values:

- `type`: `email`, `number`, `tel`, `text`, `url`

### PasswordInputProps

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `passwordToggleShowLabel` (required) | `string` |  | Accessible label for the visibility toggle when the password is hidden. |
| `passwordToggleHideLabel` (required) | `string` |  | Accessible label for the visibility toggle when the password is visible. |

### SearchInputProps

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `clearLabel` (required) | `string` |  | Accessible label for the button that clears the field's current value. |
| `hideSearchIcon` | `boolean` | `false` | Hides the leading magnifying-glass icon. Only for composites such as Combobox, where the icon is dropped once the field holds chosen values. |
| `landmark` | `boolean` | `false` | Renders the field's root as a `role="search"` landmark, named by the field's accessible name (`aria-labelledby`, `label`, or `aria-label` when the label is hidden). Give each landmark on a page a unique name so they can be told apart. Use for a page- or site-level search. Leave off for filters inside a table, toolbar, or panel, and when the consumer already wraps the field in `<search>` or `<form role="search">`, so the page doesn't collect redundant or nested landmarks. |
| `onDebouncedChange` | `(value: string) => void` |  | Called with the field's current value `debounceMs` after the user stops typing — use this (not `onChange`) to trigger the actual search/filter request so instant search doesn't fire on every keystroke. Fires immediately, bypassing the debounce, when the value is cleared. |
| `debounceMs` | `number` | `DEFAULT_DEBOUNCE_MS` | Debounce interval, in milliseconds, for `onDebouncedChange`. |
| `trailingAction` | `ReactNode` |  | Extra control rendered after the clear button, at the end of the field (e.g. Combobox's open/close chevron). |
| `showClear` | `boolean` |  | Overrides when the clear button is shown. By default it shows while the field has text. Pass `true` to keep it available when the field text is empty but the consumer holds other cleared-with-it state (e.g. Combobox's chosen values), or `false` to hide it. Never shown while `disabled`. |
| `onClear` | `() => void` |  | Called after the clear button is activated and the field text has been cleared. Lets a consumer reset any state it holds alongside the text. |
| `respectDefaultPrevented` | `boolean` | `false` | When true, a key that the consumer's `onKeyDown` marked handled with `event.preventDefault()` is not also handled by SearchInput (no Escape clear, no Enter block). Off by default, so existing callers that call `preventDefault()` for their own reasons keep today's behaviour. |

## Built from

Generated from the component source and CSS, not from ZeroHeight.

- MDS components: button, close-button, tooltip

- Semantic tokens: `--mds-bg-surface-default`, `--mds-bg-surface-strong`, `--mds-border-interactive-danger-default`, `--mds-border-interactive-primary-default`, `--mds-border-interactive-secondary-default`, `--mds-border-interactive-secondary-disabled`, `--mds-border-radius-md`, `--mds-focus-danger`, `--mds-focus-default`, `--mds-font-family-base`, `--mds-font-size-paragraph-default`, `--mds-font-size-paragraph-small`, `--mds-font-weight-bold`, `--mds-font-weight-medium`, `--mds-font-weight-regular`, `--mds-icons-xs`, `--mds-letter-spacing-default`, `--mds-line-height-paragraph-default`, `--mds-line-height-paragraph-small`, `--mds-line-height-paragraph-xs`, `--mds-spacing-sm`, `--mds-spacing-xs`, `--mds-spacing-xxs`, `--mds-stroke-weight-md`, `--mds-stroke-weight-sm`, `--mds-text-danger`, `--mds-text-default`, `--mds-text-muted`, `--mds-text-subtle`

## Usage

### Overview

Password is Input's masked-entry variant: a single-line field that hides its value by default, with a toggle to reveal it. Everything about the shared field (label, placeholder, supporting text, states, layout) behaves exactly as documented on [Text input](https://design.moodle.com/98292f05f/p/56eea2-input); this page covers what's specific to Password.

#### When to use

Use when the value that people enter needs to be masked by default with an optional reveal: account passwords, passphrase-style secrets.

#### ❌ When not to use

Don't use for values that only need light obscuring for privacy but not security (e.g. a partially-masked account number). That's a different pattern, not this variant.

### Variants

#### States

Password has no variants in code. Use the `PasswordInput` component. Masked and visible aren’t props: the toggle button switches between them. Label the toggle with `passwordToggleShowLabel` and `passwordToggleHideLabel`.

| **Variant** | **When to use** |
| :--- | :--- |
| | **Empty** No value entered. Shows the placeholder if there's one. |
| | **Filled: masked** The default state once someone types. The values show as dots, hiding the actual characters typed. |
| | **Filled: visible** After the person presses the toggle. The value shows as plain text so people can check it before submitting. |

#### Toggle button behaviour

The password input has a toggle at the end of the field. It switches between showing the password and hiding it as dots. Focus stays in the field.

| Rule | Image | Caption | Description |
| :--- | :--- | :--- | :--- |
| Do | | | MUST update the button's accessible name with its state, so screen reader users always know what pressing it will do. |
| Don't | | | MUST NOT use a static label that doesn't say what will happen or what state the field is in. |

### Guidelines

#### Content guidelines

**Supporting text**

* Put the password format requirements in the supporting text, not in the placeholder. Requirements like "must include a number and a symbol" need to stay visible while the person types.
* Show the requirements before the person types, not only after they get it wrong.
* Write requirements as what the password needs, not what's forbidden: "Must be at least 12 characters" rather than "Can't be shorter than 12 characters".

**Error messages**

* Say what's wrong and what to do about it.
* On login, don't say whether the username or the password is wrong. It tells a potential attacker which half they got right. Use one message for both, e.g. "Incorrect username or password."

**Placeholder**

* Password fields usually don't need one. The label and supporting text should be enough.

#### Accessibility guidelines

* The toggle button needs a real, focusable `<button>` with an accessible name that updates with state, not an icon alone.
* Click or Enter/Space on the toggle switches the input's `type` between `password` and `text` without moving focus away from the field or submitting the form.
* The toggle's accessible name updates based on the state: "Show password" when masked, "Hide password" when revealed.
* The toggle button is a real control and gets its own focus stop, separate from the field itself.

## Code

### Implementation

Use the panel below to test every prop, state, and variant of this component interactively. Changes you make here are reflected in the code snippet, so you can copy exactly what you need. For the full list of props and detailed documentation, click **View in Storybook**.

[Default](https://moodlehq.github.io/design-system/iframe.html?id=components-input-passwordinput--default)

Props and types (TypeScript API): [PasswordInput.d.ts](https://unpkg.com/@moodlehq/design-system@5.6.0/dist/components/input/PasswordInput.d.ts), with shared field props in [BaseInput.d.ts](https://unpkg.com/@moodlehq/design-system@5.6.0/dist/components/input/BaseInput.d.ts)

Full list of props and their types for Password.

### Implementation notes

* Don't block pasting into the field. Password managers and generated passwords depend on paste. Disabling it is a known usability anti-pattern with no real security benefit. This is enforced at the implementation level; there's no design toggle for it.

### Accessibility implementation

#### Keyboard interaction

| **Key** | **Action** |
| --- | --- |
| `Tab` | Moves focus to the field, then to the toggle button. |
| `Shift + Tab` | Moves focus to the previous interactive element. |
| `Space` / `Enter` on toggle button | Switches the value between hidden and visible, without moving focus away from the field. |

#### ARIA

Toggle button: own `aria-label`, updating with state: "Show password" when masked, "Hide password" when revealed, matching the Content design guidance above.

* Read-only: `readonly` / `aria-readonly="true"` supported at the attribute level, same as Input; no distinct visual treatment.

#### Dynamic announcements

There's no live region. The validation message is linked to the field with `aria-describedby` and the field gets `aria-invalid`. The show and hide button is named by `toggleLabel`.

## Specs

### Anatomy

*Shares* *[Text Input](https://design.moodle.com/98292f05f/p/56eea2-input)**'s Label, Required indicator, Info icon, Field container, Value/placeholder text and Supporting text exactly. Password-specific parts:*

1. **Leading icon**: fixed to a lock glyph. Not swappable, unlike Text's leading icon. Constant regardless of interaction state or content, including Disabled.
2. **Toggle button**: trailing, uses the Button component (ghost / icon-only / medium variant). Shows the "eye" icon when masked, "eye-slash" when revealed. Interactive from the moment it's present, including when the field is empty. Styles and states follow Button's guidelines.
3. **Value / masked text**: a masked value renders bold in the field's default value colour; a revealed value renders regular, matching Text's filled state.

### States

The password variant adheres to the shared state model of the[ Text input ](https://design.moodle.com/98292f05f/p/56eea2-input/t/e2b28fae53)field exactly, including the default, hover, active, focus, invalid, disabled and read-only states, as well as the same tokens and styles. The only exception is that the read-only password displays its value as plain text and is never masked.

### Behaviour

* Password follows [text input's](/56eea2-input) shared interaction behaviour exactly. Hover, active and focus states behave identically on the field itself. One addition specific to Password: the toggle button is its own focusable control, separate from the field.
