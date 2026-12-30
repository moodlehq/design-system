---
component: Modal
slug: modal
folder: modal
package: "@moodlehq/design-system@5.7.0"
status: Ready
source: https://design.moodle.com/98292f05f/v/latest/p/32be84-modal
import: @moodlehq/design-system/components/modal
types: dist/components/modal/index.d.ts
builtFrom:
  components:
    - button
    - checkbox
    - close-button
    - link
  tokens:
    - --mds-bg-surface-default
    - --mds-border-default
    - --mds-border-radius-xl
    - --mds-focus-default
    - --mds-font-family-base
    - --mds-font-size-headings-5
    - --mds-font-size-headings-6
    - --mds-font-size-paragraph-small
    - --mds-font-weight-medium
    - --mds-icons-md
    - --mds-icons-sm
    - --mds-icons-xs
    - --mds-icons-xxs
    - --mds-letter-spacing-default
    - --mds-line-height-headings-5
    - --mds-line-height-headings-6
    - --mds-line-height-paragraph-small
    - --mds-spacing-lg
    - --mds-spacing-md
    - --mds-spacing-xs
    - --mds-spacing-xxs
    - --mds-stroke-weight-md
    - --mds-stroke-weight-sm
    - --mds-text-default
    - --mds-text-subtle
---

<!-- Generated from ZeroHeight by npm run build-guidance. Do not edit. -->

# Modal

A dialogue that sits on top of the page and asks people to respond before they can carry on.

## Look-alikes

Toast · Link

Use instead: toast; popover; drawer.

## Accessibility

- Keyboard:
  - `Tab`: Moves focus to the next focusable element inside the modal. From the last one, it moves back to the first.
  - `Shift` + `Tab`: Moves focus to the previous focusable element inside the modal. From the first one, it moves to the last.
  - `Esc`: Closes the topmost layer: a menu, list, or tooltip inside the modal first, then the modal. In a Combobox, the first press closes the list, the second clears the text, and the third closes the modal.
  - `Tab` on the body: The body is a tab stop only while its content overflows, so people can scroll it with the keyboard.
- Role:
  - `dialog`. Use `alertdialog` for a confirmation that needs an immediate answer.
- Required attributes:
  - `aria-modal="true"`, and `aria-labelledby` pointing to the title.
- Announced:
  - Modal doesn't announce anything of its own. Status messages use a live region or a toast shown above the modal, never `aria-live` on the modal.
- Focus: Not documented

## Props

Generated from the component TypeScript types, not from ZeroHeight. Inherited HTML attributes are not listed.

### ModalBaseProps

Extends `HTMLAttributes<HTMLDivElement>`, except `role`, `aria-describedby`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` (required) | `boolean` |  | Whether the modal is open. The modal is controlled: update it from `onClose`. |
| `onClose` (required) | `() => void` |  | Called when people close the modal with the Close button, Esc or an outside click. |
| `title` (required) | `string` |  | Pre-translated title. Rendered as an `h2` and used as the modal's accessible name. |
| `closeAriaLabel` (required) | `string` |  | Pre-translated accessible name for the Close button. |
| `children` | `ReactNode` |  | Content slot for the body. Start any headings at level 3. |
| `primaryAction` (required) | `ModalPrimaryAction` |  | The action that completes the task the title names. Always shown. |
| `secondaryAction` | `ModalSecondaryAction` |  | The other answer to the title's question. Leave out when there is no other answer. It never closes the modal on its own: `onClick` is required, so call `onClose` (or your own close handler) from it when it is a way back. |
| `footerContent` | `ModalFooterContent` |  | One optional footer element, shown beside the actions (above them on small screens). |
| `initialFocusRef` | `RefObject<HTMLElement \| null>` |  | Element to focus on open instead of the first interactive control, such as the least destructive action. |

### ModalDialogProps

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `role` | `'dialog'` |  | ARIA role. Defaults to `dialog`. Use `alertdialog` for a confirmation that needs an immediate answer. |
| `aria-describedby` | `string` |  | Id of the element that describes the modal. Optional for a `dialog`. |

### ModalAlertDialogProps

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `role` (required) | `'alertdialog'` |  | Use `alertdialog` for a confirmation that needs an immediate answer. |
| `aria-describedby` (required) | `string` |  | Id of the confirmation's message, rendered in the body. Required so the message is read with the title. |

## Built from

Generated from the component source and CSS, not from ZeroHeight.

- MDS components: button, checkbox, close-button, link

- Semantic tokens: `--mds-bg-surface-default`, `--mds-border-default`, `--mds-border-radius-xl`, `--mds-focus-default`, `--mds-font-family-base`, `--mds-font-size-headings-5`, `--mds-font-size-headings-6`, `--mds-font-size-paragraph-small`, `--mds-font-weight-medium`, `--mds-icons-md`, `--mds-icons-sm`, `--mds-icons-xs`, `--mds-icons-xxs`, `--mds-letter-spacing-default`, `--mds-line-height-headings-5`, `--mds-line-height-headings-6`, `--mds-line-height-paragraph-small`, `--mds-spacing-lg`, `--mds-spacing-md`, `--mds-spacing-xs`, `--mds-spacing-xxs`, `--mds-stroke-weight-md`, `--mds-stroke-weight-sm`, `--mds-text-default`, `--mds-text-subtle`

## Usage

### Overview

Modal puts the interface into a special mode for one short, focused task. The page behind it can't be used until people respond or close it. It has a header with a title and a Close button, a body that holds any content, and a footer with the actions and one optional piece of footer content.

Also called: Dialog, Dialogue.

#### When to use

* Use when people must confirm an action before it happens, especially one that can't be undone.
* Use when a short form or a single choice needs people's full attention.
* Use when people must read and acknowledge a message before they carry on.

#### ❌ When not to use

* Don't use Modal for passive feedback, such as "Changes saved". Use a toast instead.
* Don't use Modal for short help about something on the page. Use a popover instead.
* Don't use Modal when people need to keep using the page while the task is open. Use a drawer instead.
* Don't use Modal as an extra page. A task with several steps, tabs, its own navigation, or a table to work through belongs on a full page.

### Variants

#### Size

Each size sets the modal's width limits at a breakpoint. Within them, the modal's width adapts to its content, up to the maximum. Plan the body for the maximum width it can get, not for one fixed size.

| **Variant** | **When to use** |
| --- | --- |
| | **Small (`sm`)** Below 576 px. At least 300 px wide, and fills the width of the screen or its container, with a 16 px margin on each side. The footer content sits above the actions. The actions sit in a right-aligned row, secondary then primary, and hug their labels. They wrap onto a new line only when the labels don't fit. |
| | **Medium (`md`)** From 576 px. Up to 500 px wide. |
| | **Large (`lg`)** From 992 px. From 500 to 800 px wide. |

#### Footer content

A modal has no footer content by default. Use it sparingly: most modals need only their actions.

| **Variant** | **When to use** |
| --- | --- |
| | **Supporting text** A short note or status about the task, such as how many items are selected. |
| | **Button** A low-prominence extra action that doesn't complete the task. |
| | **Link** A link to related help or a resource. |
| | **Checkbox** An option about the action: an opt-out, a side effect, or an acknowledgement. |

#### Secondary action

The secondary action is shown by default. Leave it out only when there's no other answer to give, such as a message people acknowledge with one button. The Close button is always there.

### Guidelines

#### Content guidelines

A modal asks people to make one decision. Write every part so they can make it without reading twice.

##### Title

* Write a specific question or action, such as "Delete course?". The title is what screen readers announce when the modal opens.
* Don't use generic titles such as "Confirm", "Confirmation", or "Warning".
* Keep "Are you sure?" for serious cases. It loses its force when every modal asks it.
* Use sentence case.

##### Content slot

* Hold one task: a message, a short form, a choice, or the controls for one action. Everything in the body serves the task the title names.
* Include only what people need to decide or finish now. Leave out background, related links, and anything they could do later. Each extra element competes with the decision.
* For a message, say what will happen and what can't be undone, in 1 or 2 sentences. Don't repeat the title.
* For a form, ask only for what this task needs, in one column, in the order people fill it in.
* Don't hide choices in tabs or accordions, and don't add links that take people away from the task.
* Start any headings in the body at level 3. The title is level 2.

##### Primary action

* It completes the task the title names. A modal has one primary action.
* Use the verb from the title, so people can connect the question to the answer: "Delete course?" and "Delete".
* Don't use "OK", "Continue", "Confirm", or "Yes". They don't say what will happen.
* Modal has no default labels. Write the label for every modal.
* Follow the [Button](/877c50-button) content guidelines for everything else.

##### Secondary action

* It's the other answer to the title's question, not a second Close button. Label it with what it does.
* When the choice has 2 real outcomes, name both: "Keep editing" next to "Discard changes", or "Save draft" next to "Publish".
* When it only takes people back with nothing changed, label it "Cancel". People look for it next to the primary action, even with a Close button in the header.
* It never completes the task. That's the primary action's job.

##### Footer content

* Keep supporting text to one short line. It's a footnote, not a second message.
* Write link text and button labels as the [Link](/68cbc8-link) and [Button](/877c50-button) content guidelines say.
* Use a checkbox for an option about the action, not for part of the task: a checkbox that's part of the task goes in the body.
* Write its label as a statement people opt into, so checked means yes: "Don't show this again" for a repeated message, "Notify participants" for a side effect, or "I understand this can't be undone" before a risky action.

| Rule | Image | Caption | Description |
| :--- | :--- | :--- | :--- |
| Do | | | SHOULD use a specific question as the title and repeat its verb in the primary action. |
| Don't | | | MUST NOT use generic titles or labels that don't say what will happen. |

#### Placement

* The modal is centred in the viewport.
* Show one modal at a time. Don't open a modal from another modal: replace its content, or move the task to a full page.

#### Accessibility guidelines

##### Colour and contrast

* The focus ring and the modal's edge reach 3:1 against the colours next to them in light mode. Dark mode isn't verified yet.
* The Scrim behind the modal is black at 42% with an 8 px blur (`--mds-scrim-background` and `--mds-scrim-blur`). This gives the modal's edge 3:1 against a white page.
* In forced-colours mode, the modal gets a 1 px border in a system colour, and the Close icon uses the system button colour.
* When people ask for reduced transparency, the blur is removed and the dim stays.
* Text in the title, body, and footer reaches 4.5:1.

##### Focus

* Focus stays inside the modal while it's open, and every focusable element shows a visible focus ring. Behaviour says where focus goes when the modal opens and closes.

##### Labelling

* Every modal needs a visible title. It's the modal's accessible name.
* The Close button MUST have a translated accessible name, such as "Close", so screen reader users know what it does. Its target is at least 24 × 24 px.
* A confirmation that needs an immediate answer uses the `alertdialog` role. Its short message is linked as the modal's description by hand, so it's read with the title.

### Related

##### Alternatives

**Alert**

The message that stays in the page flow until people dismiss it.

**Toast**

The short messages telling users what has happened as a result of an action or system event.

##### Used with

**Button**

The primary and secondary actions, and the Button option in the footer.

**Close button**

Closes the modal from the header.

**Link**

The Link option in the footer.

**Checkbox**

The Checkbox option in the footer.

## Code

### Implementation

[Default](https://moodlehq.github.io/design-system/iframe.html?id=components-modal--default)

### Accessibility implementation

#### Keyboard interaction

| **Key** | **Action** |
| --- | --- |
| `Tab` | Moves focus to the next focusable element inside the modal. From the last one, it moves back to the first. |
| `Shift` + `Tab` | Moves focus to the previous focusable element inside the modal. From the first one, it moves to the last. |
| `Esc` | Closes the topmost layer: a menu, list, or tooltip inside the modal first, then the modal. In a Combobox, the first press closes the list, the second clears the text, and the third closes the modal. |
| `Tab` on the body | The body is a tab stop only while its content overflows, so people can scroll it with the keyboard. |

#### ARIA

* Role: `dialog`. Use `alertdialog` for a confirmation that needs an immediate answer.
* Required attributes: `aria-modal="true"`, and `aria-labelledby` pointing to the title.
* Description: `aria-describedby` pointing to a short message, such as a confirmation's body. It's required for `alertdialog` and optional for `dialog`. Link it by hand, because Modal has no description field.
* The title is an `h2`. Headings in the body start at `h3`.
* The page behind the modal is inert, so keyboard and assistive technology can't reach it.
* The Close button's accessible name is passed in as a translated string, such as "Close".

#### Dynamic announcements

* Modal doesn't announce anything of its own. Status messages use a live region or a toast shown above the modal, never `aria-live` on the modal.

## Specs

### Anatomy

1. **Header**: holds the title and the Close button.
2. **Title**: the modal's heading and accessible name.
3. **Close button**: closes the modal. Always shown.
4. **Body**: holds the Content slot, and scrolls when the content is taller than the space.
5. **Content slot**: any content the task needs.
6. **Footer**: holds the actions and the footer content.
7. **Footer content** *(Optional)*: supporting text, a Button, a Link, or a Checkbox.
8. **Secondary action** *(Optional)*: the other answer to the title, or the way back with nothing changed.
9. **Primary action**: completes the task the title names. There's always one.

### States

Modal has no interactive states of its own. Its Close button, actions, and footer content keep the states of their own components.

### Layout and sizing

* Each size sets width limits, and the modal adapts to its content within them: `sm` is at least 300 px and fills the width of the screen or its container, with a 16 px margin on each side, `md` is up to 500 px, and `lg` is 500 to 800 px.
* On `md` and `lg`, the height fits the content up to 560 px overall. Past that, the body scrolls and the header and footer stay in view.

* On `sm`, the height is limited to the screen height minus 64 px, so a strip of the page stays visible.
* A long title wraps. It doesn't truncate.

### Behaviour

* When the modal opens, focus moves to the first interactive control, and the page behind becomes inert and stops scrolling.
* When people press Esc, only the topmost layer closes. A menu, list, or tooltip open inside the modal closes first, and then the modal. In a Combobox, the first press closes the list, the second clears the text, and the third closes the modal.
* When people click outside the modal, it closes. Nothing happens when the body has input, when the footer content is a checkbox, or when the modal is an `alertdialog`, so people don't lose their input or miss a choice by accident.
* When people close a modal with unsaved input, the input is discarded without a warning.
* When the modal closes, focus returns to the element that opened it.
* Modal doesn't animate when it opens or closes.
* Modal sits on a Scrim, which dims and blurs the page behind it. The Scrim is a separate component, not part of Modal's anatomy. It uses `--mds-scrim-background` (black at 42%) and `--mds-scrim-blur` (8 px).

### Responsive behaviour

* Size follows the breakpoint. Below the sm breakpoint (576 px), Modal uses its `sm` size and fills the width of the screen or its container, with a 16 px margin on each side. From the sm breakpoint it uses `md`, and from the lg breakpoint (992 px) it uses `lg`.
* The footer content sits above the actions. The actions stay in a right-aligned row, secondary then primary, and hug their labels.
* When the labels don't fit on one line, the actions wrap onto a new line. They don't stack at full width.
* The title uses a smaller heading, and the Close button uses its small size.
* The footer actions stay visible above the on-screen keyboard.
