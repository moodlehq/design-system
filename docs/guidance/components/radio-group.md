---
component: Radio group
slug: radio-group
folder: radio
package: "@moodlehq/design-system@5.7.0"
status: Ready
source: https://design.moodle.com/98292f05f/v/latest/p/366522-radio-group
import: @moodlehq/design-system/components/radio
types: dist/components/radio/index.d.ts
builtFrom:
  components: []
  tokens:
    - --mds-bg-interactive-danger-default
    - --mds-bg-interactive-primary-default
    - --mds-bg-interactive-primary-disabled
    - --mds-bg-interactive-secondary-disabled
    - --mds-bg-surface-default
    - --mds-border-feedback-danger
    - --mds-border-interactive-danger-default
    - --mds-border-interactive-secondary-default
    - --mds-border-interactive-secondary-disabled
    - --mds-border-radius-pill
    - --mds-focus-default
    - --mds-font-family-base
    - --mds-font-size-paragraph-default
    - --mds-font-size-paragraph-small
    - --mds-font-weight-medium
    - --mds-font-weight-regular
    - --mds-letter-spacing-default
    - --mds-line-height-paragraph-default
    - --mds-line-height-paragraph-small
    - --mds-line-height-paragraph-xs
    - --mds-spacing-md
    - --mds-spacing-none
    - --mds-spacing-offset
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

# Radio group

A form field that lets people choose exactly one option from a short set that stays in view.

## Look-alikes

Checkbox · Select · Switch · Choicebox

## Accessibility

- Keyboard:
  - `Tab`: Moves focus into the group, onto the selected radio, or onto the first radio when none is selected. When the info icon is on, it takes focus first. When focus is already inside the group, moves it to the next focusable element after the group.
  - `Shift` + `Tab`: Moves focus out of the group to the previous focusable element.
  - `Space`: Selects the focused radio if it isn't already selected.
  - `Arrow Down` / `Arrow Right`: Moves focus to the next radio and selects it. From the last radio, moves to the first.
  - `Arrow Up` / `Arrow Left`: Moves focus to the previous radio and selects it. From the first radio, moves to the last.
- Role:
  - Group the native radio inputs (`input` with `type="radio"`) in a `fieldset` with a `legend`, or in an element with `role="radiogroup"`.
- Required attributes:
  - Name the group with the `legend`, or with `aria-labelledby` pointing to the group label when using `role="radiogroup"`. Give every radio in the group the same `name`.
- Announced: Not documented
- Focus: Not documented

## Props

Generated from the component TypeScript types, not from ZeroHeight. Inherited HTML attributes are not listed.

### RadioGroupProps

Extends `HTMLAttributes<HTMLDivElement>`, except `onChange`, `defaultValue`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` |  | Pre-translated group label (the question). Also the accessible name fallback when hideLabel is true. |
| `hideLabel` | `boolean` | `false` | Hides the visible label row (label, required marker, info button). Supply aria-label, aria-labelledby, or label so the group keeps an accessible name. |
| `options` (required) | `RadioGroupOption[]` |  | The options to render, each as a Radio. Use 2 to 5 options. |
| `name` | `string` |  | Shared name for every radio input. Generated when omitted. |
| `value` | `string` |  | Selected value (controlled). Pair with onChange. |
| `defaultValue` | `string` |  | Initially selected value (uncontrolled). |
| `onChange` | `(value: string, event: ChangeEvent<HTMLInputElement>) => void` |  | Called with the newly selected value when the selection changes. The value comes first, so React Hook Form's `register()` (which expects an event) isn't supported. Use `Controller` instead: `<RadioGroup value={field.value} onChange={field.onChange} onBlur={field.onBlur} inputRef={field.ref} />`. |
| `onBlur` | `FocusEventHandler<HTMLDivElement>` |  | Called when focus leaves the group. Moving between radios, or from the info button to a radio, doesn't count. |
| `inputRef` | `Ref<HTMLInputElement>` |  | Ref to the first enabled radio input, for programmatic focus (for example a form library focusing the field on error). `ref` targets the root wrapper. |
| `orientation` | `RadioGroupOrientation` |  | Layout of the options. Defaults to 'vertical'. Horizontal does not wrap: it switches to vertical by itself when the options don't fit on one line. Use it only for a few short labels. |
| `required` | `boolean` |  | Marks the group as required: shows the asterisk and enables native required validation on the radios. |
| `disabled` | `boolean` | `false` | Disables every radio and mutes the supporting text. Takes precedence over invalid. |
| `invalid` | `boolean` | `false` | Marks every radio invalid and turns the supporting text to the danger colour. Fully controlled: the group stays invalid until the caller sets `invalid` to false, so the error on screen always matches the form's state. Clear it in `onChange` (form libraries that re-validate on change, like React Hook Form after a failed submit, do this for you). Only the native `required` error clears by itself once an option is selected. |
| `invalidFeedback` | `string` |  | Pre-translated error message shown in place of supportingText while invalid. Also shown when native required validation fails, in place of the browser's message (which follows the browser's language, not the user's). Pass it whenever `required` is set, even while `invalid` is false. |
| `supportingText` | `string` |  | Pre-translated guidance shown below the options. |
| `infoTooltipLabel` | `string` |  | Pre-translated accessible name for the info button. Include the field label so the button is identifiable out of context (for example, "More information about Delivery method"). The button is rendered only when this is set. |

Allowed values:

- `orientation`: `vertical`, `horizontal`

## Built from

Generated from the component source and CSS, not from ZeroHeight.

- MDS components: none

- Semantic tokens: `--mds-bg-interactive-danger-default`, `--mds-bg-interactive-primary-default`, `--mds-bg-interactive-primary-disabled`, `--mds-bg-interactive-secondary-disabled`, `--mds-bg-surface-default`, `--mds-border-feedback-danger`, `--mds-border-interactive-danger-default`, `--mds-border-interactive-secondary-default`, `--mds-border-interactive-secondary-disabled`, `--mds-border-radius-pill`, `--mds-focus-default`, `--mds-font-family-base`, `--mds-font-size-paragraph-default`, `--mds-font-size-paragraph-small`, `--mds-font-weight-medium`, `--mds-font-weight-regular`, `--mds-letter-spacing-default`, `--mds-line-height-paragraph-default`, `--mds-line-height-paragraph-small`, `--mds-line-height-paragraph-xs`, `--mds-spacing-md`, `--mds-spacing-none`, `--mds-spacing-offset`, `--mds-spacing-xs`, `--mds-spacing-xxs`, `--mds-stroke-weight-md`, `--mds-stroke-weight-sm`, `--mds-text-danger`, `--mds-text-default`, `--mds-text-muted`, `--mds-text-subtle`

## Usage

### Overview

Radio group wraps a set of Radio buttons in a labelled form field. The group supplies the question, the required marker, an optional info icon, and a supporting or error message, so each radio only has to describe its own option. Choosing one option clears the others, which keeps the answer single and lets people compare every option before they decide.

#### When to use

* Use this whenever people choose exactly one option from 2 to 5 and need to see them all. Each option is a [Radio button](https://design.moodle.com/98292f05f/v/latest/p/279392-radio-button), which covers the individual option and its states.
* Use when people must choose exactly one option and the answer is submitted with a form.
* Use when the set is small and fixed, so every option can stay in view at once.
* Use when comparing the options side by side helps people decide, which a collapsed list hides.
* Use when a short text label is enough to understand each option.

#### ❌ When not to use

* Don't use when people can select more than one option, use [Checkbox](https://design.moodle.com/98292f05f/v/latest/p/12e8f6) instead.
* Don't use for a single on or off setting that takes effect immediately, use [Switch](https://design.moodle.com/98292f05f/p/585368) instead.
* Don't use for 6 or more options, use [Select](https://design.moodle.com/98292f05f/v/latest/p/013ac0-select) instead.
* Don't use when each option needs a description or an icon, use [Choicebox](https://design.moodle.com/98292f05f/v/latest/p/78314c-choicebox) instead.

### Variants

#### Content options

Toggles that show or hide parts of the field. They combine freely.

| **Variant** | **When to use** |
| :--- | :--- |
| | **Show label** Shows the group label above the options. Keep it on so the question is always visible. Hide it only when a nearby heading already names the choice, and give the group an accessible name in code. |
| | **Info** Adds an info icon beside the label. Use it only when the label and supporting text can't explain the choice on their own. |
| | **Required** Adds a red asterisk beside the label. Use it when people must choose an option before the form can be submitted, and turn on required validation with it. |
| | **Support text** Adds a line below the options for guidance. The same line carries the error message when the group is invalid. Turn it on when the label alone doesn't say what to choose or why. |

For more on writing labels, using the info icon, and writing supporting text, see [Input](https://design.moodle.com/98292f05f/v/latest/p/56eea2-input).

#### Orientation

Controls how the options sit relative to each other.

| **Orientation** | **When to use** |
| --- | --- |
| | **Vertical** Stacks the options in one column. This is the default. Use it for most groups, and for any option with a long label. |
| | **Horizontal** Places the options in a single row. Use it only when every label is short and all options fit on one line at the narrowest width the group appears |

### Guidelines

#### Usage guidelines

* Ask one question per group. Give separate questions their own groups, each with its own label.
* Pre-select the most common or recommended option when one clearly exists. Leave every option unselected when all options are equally valid, so people make an active choice.
* Order options logically: by how often people choose them, from most to least recommended, or alphabetically. Don't randomise the order.
* Use one control type per group. Don't mix radio buttons and checkboxes.
* Add a "None" option when people need to be able to clear their choice.

| Rule | Image | Caption | Description |
| :--- | :--- | :--- | :--- |
| Do | | | Pre-select the recommended option when one clearly exists. |
| Don't | | | Don't pre-select an option when every option is equally valid. |

#### Content guidelines

##### Content structure and constraints

* Name the group with a short noun phrase in the label. Aim for 5 words or fewer.
* The group holds Radio buttons only. Don't place other controls or custom content between the options.
* Keep supporting text to one short sentence that says what to choose or why it matters. Don't repeat the label.

For how to write the option labels themselves, see [Radio button](https://design.moodle.com/98292f05f/v/latest/p/279392-radio-button).

##### Copywriting

* Write the group label in sentence case. Name the choice rather than giving an instruction.
* Write error messages that say what to do next, as a full sentence.

| Rule | Image | Caption | Description |
| :--- | :--- | :--- | :--- |
| Do | | | Name the choice with a short noun phrase. |
| Don't | | | Don't turn the label into an instruction. |

| Rule | Image | Caption | Description |
| :--- | :--- | :--- | :--- |
| Do | | | Say what to do next. |
| Don't | | | Don't describe the failure without saying how to fix it. |

#### Placement

* Vertical groups space the options with spacing.xs. Horizontal groups use [spacing.md](http://spacing.md). Keep the built-in spacing, and don't add margins between the label, the options, and the supporting text.
* Put 2 to 5 radio buttons in a group. One radio isn't a choice, and a longer list is a job for Select. In Figma, the Options slot accepts Radio button instances only and is set to this range.
* Use Vertical by default. Use Horizontal sparingly.

| Rule | Image | Caption | Description |
| :--- | :--- | :--- | :--- |
| Do | | | Use a group for a small, fixed set of 2 to 5 options. |
| Don't | | | Don't use a group for a long list. Use Select instead. |

| Rule | Image | Caption | Description |
| :--- | :--- | :--- | :--- |
| Caution | | | Give user at least 2 options to choose between. |
| Don't | | | Don't use a single radio button. Use a Checkbox or a Switch for a binary choice. |

| Rule | Image | Caption | Description |
| :--- | :--- | :--- | :--- |
| Do | | | Stack the options vertically by default. |
| Caution | | | Use Horizontal sparingly, and only when every option fits on one line. |

#### Accessibility guidelines

##### Colour and contrast

* The group label and the supporting text must meet a 4.5:1 contrast ratio against the background (Web Content Accessibility Guidelines (WCAG) level AA).
* Pair red indicators with an error message. Never rely on colour alone to indicate an invalid state; always include the error message in the supporting text.

##### Focus

* Focus enters the group on the selected option, or on the first option when none is selected. The group itself doesn't take focus.
* When the info icon is on, it comes before the options in the tab order.

##### Labelling

* Every group needs a name that assistive technology can announce. The group label provides it. When Show label is off, supply the name in code.
* Mark a required group as required in code too, so assistive technology announces it and not only the asterisk.
* Give the info icon-button a descriptive accessible name that includes the label, such as "More information about notification frequency".

### Related

##### Used with

**Radio button**

each option in the group is a Radio button. Its page covers the indicator, label content, and the selected, focus, and disabled states.

## Code

### Storybook

[Default](https://moodlehq.github.io/design-system/iframe.html?id=components-radio-radiogroup--default)

Import `RadioGroup` from `@moodlehq/design-system/components/radio`. It ships in the same folder as Radio button, not a folder of its own.

### Accessibility implementation

#### Keyboard interaction

| **Key** | **Action** |
| --- | --- |
| `Tab` | Moves focus into the group, onto the selected radio, or onto the first radio when none is selected. When the info icon is on, it takes focus first. When focus is already inside the group, moves it to the next focusable element after the group. |
| `Shift` + `Tab` | Moves focus out of the group to the previous focusable element. |
| `Space` | Selects the focused radio if it isn't already selected. |
| `Arrow Down` / `Arrow Right` | Moves focus to the next radio and selects it. From the last radio, moves to the first. |
| `Arrow Up` / `Arrow Left` | Moves focus to the previous radio and selects it. From the first radio, moves to the last. |

#### Invalid interaction

* In code, the required-field error clears automatically. If you set invalid yourself, clear it in onChange when you re-validate.

#### ARIA

* Role:
    * Group the native radio inputs (`input` with `type="radio"`) in a `fieldset` with a `legend`, or in an element with `role="radiogroup"`.
* Required attributes:
    * Name the group with the `legend`, or with `aria-labelledby` pointing to the group label when using `role="radiogroup"`.
    * Give every radio in the group the same `name`.
* Optional attributes:
    * `aria-describedby` on the group, pointing to the supporting text or the error message.
    * `required` on the radios, or `aria-required="true"` on a `radiogroup`, when the group is required.
    * `aria-invalid="true"` on each radio while the group is invalid.
    * `disabled` on each radio when the group is disabled.

#### Dynamic announcements

When the error appears without focus moving into the group, announce it so screen reader users don't miss it. Either move focus to the first invalid group, or render the message in a live region (`aria-live="polite"`).

## Specs

### Anatomy

1. **Group label**: names the choice.
2. **Required indicator** *(optional)*: a trailing asterisk in `text.danger`. Shown only when a selection is mandatory.
3. **Info icon** *(optional)*: a small circular icon-button beside the label that explains the choice. 
4. **Options**:  Choice items, made up of radio buttons, stacked or arranged in a row within a container for 2 to 5 options.
5. **Supporting text** *(optional)*: guidance at rest, or the error message when the group is invalid.

### States

| | **Default**Resting state. No option is selected unless the form provides a default value. |
| :--- | :--- |
| | **Disabled**The group can't be focused or changed. Every radio is disabled and the supporting text mutes. The label and required indicator keep their colours so the field stays identifiable. Use it when the question doesn't apply in the current context, and don't use it as a substitute for hiding the group. |
| | **Invalid**Applied when a required group is submitted without a selection. The supporting text turns red and carries the error message, and every radio shows its invalid treatment. The label doesn't change. Always write the message, so the error doesn't rely on colour. |

### Layout and sizing

* A vertical group grows taller with each option. A horizontal group stays on one line, so its options must fit the available width.
* When the group becomes invalid, the error message takes the place of the supporting text.

### Behaviour

* Selecting an option clears any other selection, and removes the invalid state and the error message straight away.
* Show the invalid state when someone submits a required group without a selection, not before they've had the chance to choose.
* A disabled group can't be focused or changed. Use it only when the question doesn't apply in the current context, and hide the group when the reason isn't obvious.

### Responsive behaviour

* Vertical groups keep their layout at every breakpoint.
* Horizontal groups don't wrap. Switch to Vertical when the options no longer fit on one line, which usually means small screens.

| Rule | Image | Caption | Description |
| :--- | :--- | :--- | :--- |
| Do | | | Switch a Horizontal group to Vertical when the options no longer fit. |
| Don't | | | On a narrow screen, avoid horizontal overflow, clipping or wrapping. |
