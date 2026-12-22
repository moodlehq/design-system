---
component: Spinner
slug: spinner
folder: spinner
package: "@moodlehq/design-system@5.7.0"
status: Ready
source: https://design.moodle.com/98292f05f/v/latest/p/5321c6-spinner
import: @moodlehq/design-system/components/spinner
types: dist/components/spinner/index.d.ts
builtFrom:
  components: []
  tokens:
    - --mds-font-family-base
    - --mds-font-size-paragraph-default
    - --mds-font-weight-regular
    - --mds-letter-spacing-default
    - --mds-line-height-paragraph-default
    - --mds-spacing-md
    - --mds-spacing-xs
    - --mds-stroke-weight-md
    - --mds-stroke-weight-xl
    - --mds-text-default
    - --mds-text-inverse
---

<!-- Generated from ZeroHeight by npm run build-guidance. Do not edit. -->

# Spinner

Shows that something is in progress when the length of the wait can't be measured.

## Look-alikes

Progress bar

## Accessibility

- Keyboard:
  - `Tab`: Moves focus past the Spinner. It isn't focusable.
  - `Shift + Tab`: Moves focus back past the Spinner. It isn't focusable.
- Role:
  - The element that holds the accessible label uses `role="status"`, which is a polite live region.
- Required attributes:
  - An accessible label, passed as a prop and visually hidden by default. The graphic is decorative, so hide it from assistive technology with `aria-hidden="true"`. Don't put `role="status"` and `aria-hidden="true"` on the same element. The announcement is cancelled.
- Announced:
  - Because the spinner is a live region, screen readers announce its label when it appears.
  - When the result isn't obvious from the content that replaces the spinner, announce the end of the wait in the consuming experience.
- Focus: Not documented

## Props

Generated from the component TypeScript types, not from ZeroHeight. Inherited HTML attributes are not listed.

### SpinnerProps

Extends `HTMLAttributes<HTMLSpanElement>`, except `children`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `labelText` (required) | `string` |  | Pre-translated text saying what is happening, e.g. "Saving changes...". Always required: it is the spinner's accessible name, and is shown on screen only when `showLabel` is true. Prefer this over `aria-label`: an `aria-label` override replaces the accessible name, and with `showLabel` on it must still contain the visible text (WCAG 2.5.3 Label in Name). |
| `showLabel` | `boolean` | `false` | Shows `labelText` as visible text. When false, the text stays available to screen readers only. |
| `size` | `SpinnerSize` | `'sm'` | How much space the spinner takes. Small sits inside or beside a control; large is for a page or main content area. |
| `appearance` | `SpinnerAppearance` | `'primary'` | Colours of the ring and label. Use `inverse` on dark or strongly coloured surfaces, such as a filled primary button. |
| `delay` | `boolean` | `false` | Waits about 300ms before showing the spinner, so loads that finish quickly don't flash. Use it for content loading in a region or on a page. Leave it off for a response to something the person has just done, which should show straight away. |

Allowed values:

- `size`: `sm`, `lg`
- `appearance`: `primary`, `inverse`

## Built from

Generated from the component source and CSS, not from ZeroHeight.

- MDS components: none

- Semantic tokens: `--mds-font-family-base`, `--mds-font-size-paragraph-default`, `--mds-font-weight-regular`, `--mds-letter-spacing-default`, `--mds-line-height-paragraph-default`, `--mds-spacing-md`, `--mds-spacing-xs`, `--mds-stroke-weight-md`, `--mds-stroke-weight-xl`, `--mds-text-default`, `--mds-text-inverse`

## Usage

### Overview

A spinner tells people the system is working on something and they need to wait. It sits where the wait is happening, so people can see which part of the page is busy.

It doesn't show how long the wait will be or how far along it is. When the wait is long, or the result isn't obvious, pair it with a short message.

#### When to use

* Use when someone has started an action and the system needs a moment to respond.
* Use when a small part of the page is loading content and its shape can't be predicted.
* Use when the wait has no known length and progress can't be measured.
* Use when the system is generating content that will appear in the place where the spinner sits.
* Use when a page can't show anything useful until a check or a launch finishes, and there's no layout to preview.

#### ❌ When not to use

* Don't use when the total is known or progress can be measured. Use a [Progress bar](https://zeroheight.com/98292f05f/v/latest/p/76a5ba-progress-bar) instead.
* Don't use to load content for the first time when its layout is already known. Show a placeholder that matches the layout, and replace it when the content arrives.
* Don't use for waits that finish almost straight away. Show nothing.
* Don't use to cover content with a translucent layer. Show the wait where it happens: a placeholder for a first load, or a spinner next to the item for a save.
* Don't use as a stand-in for an error or an empty state. Show the actual message.

### Variants

#### Size

Set with the `size` property. If you leave it out, you get `sm`. Size controls how much space the spinner takes and how much attention it asks for. Pick the size for the space the wait is happening in. The size also sets where the label goes: beside a Small spinner, beneath a Large one.

| **Variant** | **When to use** |
| :--- | :--- |
| | **Small (****`sm`****)**Use inside or beside a control or a line of text, where space is tight and the wait belongs to that one element. |
| | **Large (****`lg`****)**Use when a section, the whole page, or its main content area is waiting on a check or on generated content. Always show a message beneath it. |

#### Label

The label is optional visible text that says what's happening. Turn it on with the `showLabel` property and write the text in `labelText`. It is off by default. An accessible label is always present, whether the visible one is on or off.

| **Variant** | **When to use** |
| --- | --- |
| | **Label off**Use when the surrounding content already says what's happening. Screen readers still read the label out. |
| | **Label on**Use for the Large size, and whenever the wait may run long or the reason for it isn't obvious. |

#### Appearance

Set with the `appearance` property. Appearance sets the colours of the spinner so it stays visible on the surface it sits on.

| **Variant** | **When to use** |
| --- | --- |
| | **Primary (****`primary`****)**Use on light and neutral surfaces. This is the appearance for most contexts. |
| | **Inverse (****`inverse`****)**Use on dark or strongly coloured surfaces, where a light spinner is needed to meet contrast, for example inside a filled primary button. |

### Guidelines

#### Content guidelines

##### Content structure and constraints

* Show the label as visible text on the Large size, and whenever the wait may run long.
* For a short wait inside or beside a control, the label can stay visually hidden.
* Don't put other content, such as icons or counts, inside the spinner.

| Rule | Image | Caption | Description |
| :--- | :--- | :--- | :--- |
| Do | | | MUST show a message beneath the Large size so people know what they're waiting for. |
| Don't | | | MUST NOT leave the Large size without a message. People can't tell what's happening. |

##### Content behaviour

* When a wait may run long, add text that says what's happening.
* Don't let a spinner run without end. After a reasonable wait, replace it with a message that explains what happened and offers a retry.

##### Copywriting

* Say what's happening, not just that the system is working. Start with a verb ending in "-ing", then the thing it's acting on: "Saving changes…", "Checking your access…".

* Use "Loading…" only when nothing more specific is true.
* Use sentence case and end with an ellipsis character (…).
* Keep it to one short line. Don't explain the delay or apologise for it.

| Rule | Image | Caption | Description |
| :--- | :--- | :--- | :--- |
| Do | | | SHOULD name what's happening in a short phrase. |
| Don't | | | SHOULD NOT write a long sentence that explains the delay. |

#### Placement

* Put the spinner where the wait is happening: inside or beside the control for an action, and in the content area for a load.
* In a field or an in-place edit, put the spinner at the end of the field.
* Inside a button, show the spinner next to the button text or in place of it.
* Show one spinner per region. Don't stack or nest spinners.
* On a page or in its main content area, centre the Large spinner in the area that's waiting.
* Put the visible label beside a Small spinner and beneath a Large one. This follows the size, so there is no separate position setting.
* The gap between the spinner and its label is `--mds-spacing-xs` on a Small spinner and `--mds-spacing-md` on a Large one.

#### Accessibility guidelines

##### Colour and contrast

* Make sure the spinner meets 3:1 contrast against the surface it sits on, including surfaces that aren't white.
* Set `appearance` by the surface the spinner sits on, not by preference. Use `primary` on light and neutral surfaces and `inverse` on dark or strongly coloured surfaces. Choose the one whose indicator meets 3:1 against that surface.

##### Focus

* Don't move focus to the spinner, and don't trap focus while it shows.

##### Labelling

* Every spinner needs an accessible label that says what's happening, even when the label isn't shown.
* Write the label as a short phrase that makes sense when it's read out on its own.

### Related 

##### Alternatives

**Progress bar**

Use it instead when the total is known and you can show how much is done.

## Code

### Storybook

[Default](https://moodlehq.github.io/design-system/iframe.html?id=components-spinner--default)

### Accessibility implementation

#### Keyboard interaction

| **Key** | **Action** |
| --- | --- |
| `Tab` | Moves focus past the Spinner. It isn't focusable. |
| `Shift + Tab` | Moves focus back past the Spinner. It isn't focusable. |

#### ARIA

* Role:
    * The element that holds the accessible label uses `role="status"`, which is a polite live region.
* Required attributes:
    * An accessible label, passed as a prop and visually hidden by default.
    * The graphic is decorative, so hide it from assistive technology with `aria-hidden="true"`.
    * Don't put `role="status"` and `aria-hidden="true"` on the same element. The announcement is cancelled.
* Optional attributes:
    * `aria-busy="true"` on the region that's loading, while the spinner shows.

#### Dynamic announcements

* Because the spinner is a live region, screen readers announce its label when it appears.
* When the result isn't obvious from the content that replaces the spinner, announce the end of the wait in the consuming experience.

#### Reduced motion

* Use `prefers-reduced-motion: reduce` to slow the rotation instead of stopping it, so the spinner still reads as activity.

## Specs

### Anatomy

1. **Track**: the faint full ring that shows the path the indicator travels.
2. **Indicator**: the moving part that shows something is in progress.
3. **Label** *(optional)*: visible text that says what's happening. When it isn't shown, an accessible label is still required.

### States

#### Motion

| **States** | **Description** |
| --- | --- |
| | **Loading**Applies whenever the wait is on. The indicator rotates continuously until the content, or a message, replaces the spinner. Use it for every wait, including inside a button. |
| | **Reduced motion**Applies when the person's device is set to reduce motion. The indicator rotates more slowly instead of stopping, so it still reads as activity. Keep the label so the wait is clear without relying on movement. |

### Behaviour

* The spinner isn't interactive. It can't be focused, clicked or tapped.
* For content that loads in a region or on a page, wait about 300ms before showing the spinner, so quick loads don't flash.
* For a response to something the person has just done, show the spinner straight away.
* Stop the control that started the action from being used again while the spinner shows, so the action can't be sent twice.
* When someone has asked their device to reduce motion, the spinner rotates more slowly instead of stopping, so it still reads as activity. Keep the label so the wait is clear without relying on movement.

### Responsive behaviour

* The spinner doesn't change size at breakpoints. Choose the size for the space it sits in, not for the screen.
