---
component: Board tile
slug: board-tile
folder: board-tile
package: "@moodlehq/design-system@5.7.0"
status: In progress
source: https://design.moodle.com/98292f05f/v/latest/p/290252-board-tile
import: @moodlehq/design-system/components/board-tile
types: dist/components/board-tile/index.d.ts
builtFrom:
  components:
    - badge
    - button
    - dropdown
  tokens:
    - --mds-bg-surface-default
    - --mds-bg-surface-subtle
    - --mds-blur-lg
    - --mds-border-default
    - --mds-border-interactive-primary-default
    - --mds-border-interactive-primary-hover
    - --mds-border-interactive-secondary-hover
    - --mds-border-radius-lg
    - --mds-border-subtle
    - --mds-font-family-base
    - --mds-font-size-paragraph-small
    - --mds-font-weight-medium
    - --mds-line-height-paragraph-small
    - --mds-offset-lg
    - --mds-spacing-md
    - --mds-spacing-xs
    - --mds-spacing-xxs
    - --mds-stroke-weight-md
    - --mds-stroke-weight-sm
    - --mds-text-default
---

<!-- Generated from ZeroHeight by npm run build-guidance. Do not edit. -->

# Board tile

A container for a single dashboard block that people can move, resize, hide, and remove.

## Props

Generated from the component TypeScript types, not from ZeroHeight. Inherited HTML attributes are not listed.

### BoardTileProps

Extends `HTMLAttributes<HTMLElement>`, except `children`, `content`, `title`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `never` |  | Not rendered. Block markup belongs in `content`. Typed as `never` so TypeScript rejects it; a runtime value still warns. Other props, including `data-*`, `style`, `className` and `id`, reach the root `<section>`. The root also carries `data-phase` (`picked`, `dragging` or `dropped`, from `interaction`) so tests can wait on it. It follows the prop, not the animation, so it is set under reduced motion too, when the `mds-board-tile--dropped` class is not. |
| `title` (required) | `string` |  | Visible block title. Caller-supplied translated string. Rendered as a heading. |
| `content` | `ReactNode` |  | Block content. The tile does not restyle this slot. Pass the block's own markup here. `children` are not rendered. |
| `ariaLabel` | `string` |  | Accessible name for the tile when it should differ from `title`. When omitted, the tile is named by its heading. |
| `labels` (required) | `BoardTileLabels` |  | Strings for every control the tile can show. Required even for view mode, so turning editing or hidden on never falls back to English. |
| `editing` | `boolean` | `false` | Shows the move handle, resize handle, remove button, and actions menu. |
| `hidden` | `boolean` | `false` | Hidden from students: dashed border, badge, and dimmed content. |
| `interaction` | `BoardTileState \| null` |  | What the tile is doing: `picked`, `dragging` or `dropped`, for one handle. Omit or pass `null` at rest. Set it from `onInteraction` and clear it when the pickup is cancelled. After a drop, set `dropped`: the tile plays the drop once and ends it itself, so there is nothing to clear afterwards. |
| `actions` | `BoardTileAction[]` |  | Block actions, excluding remove. Rendered in a Dropdown. Omit or pass `[]` to hide the menu. |
| `onRemove` | `() => void` |  | Shows the remove button and is called when it is pressed. |
| `onInteraction` | `(event: BoardTileEvent) => void` |  | Called for everything the tile does: pickup, drop, cancel, direction moves and drag start. Switch on `event.type`. Focus leaving a picked-up handle is reported as `commit` with source `blur`, the same as a deliberate drop. Clear `interaction` straight away and do slow work (saving, announcing) afterwards. Pressing the other handle sends this `commit` and then its `dragstart`, and a host that is still saving would otherwise miss the drag. The tile holds that `dragstart` until `interaction` is no longer `picked`, as a safety net. |
| `statusMessage` | `string` |  | Caller-supplied text announced through a polite live region while a tile is moved or resized. The wording is not decided in the design system. The region is always rendered and is silent until this is set. If the page already has its own live region for moves, announce through one of the two, not both, or each move is read twice. |

## Built from

Generated from the component source and CSS, not from ZeroHeight.

- MDS components: badge, button, dropdown

- Semantic tokens: `--mds-bg-surface-default`, `--mds-bg-surface-subtle`, `--mds-blur-lg`, `--mds-border-default`, `--mds-border-interactive-primary-default`, `--mds-border-interactive-primary-hover`, `--mds-border-interactive-secondary-hover`, `--mds-border-radius-lg`, `--mds-border-subtle`, `--mds-font-family-base`, `--mds-font-size-paragraph-small`, `--mds-font-weight-medium`, `--mds-line-height-paragraph-small`, `--mds-offset-lg`, `--mds-spacing-md`, `--mds-spacing-xs`, `--mds-spacing-xxs`, `--mds-stroke-weight-md`, `--mds-stroke-weight-sm`, `--mds-text-default`

## Usage

### Overview

Board tile frames one block on the Flexible dashboard board. In edit mode, people can arrange the tile with its Move and Resize handles, remove it, or open its actions. The block supplies its own content, and the tile doesn't restyle that content.

#### When to use

* Use when a block needs a frame on the Flexible dashboard board.
* Use when people need to move or resize a block while the dashboard is being edited.
* Use when a hidden block needs a visible badge and a dashed border, not colour or opacity alone.
* Use when people need to remove a block, or open its actions, from the tile header.

#### ❌ When not to use

* Don't use Board tile as a general page card, course card, or content card outside the Flexible dashboard board. Use a page or course layout instead.
* Don't use Board tile to define the board grid, column counts, or placement. The board layout handles that.

### Variants

Edit hover is not a variant. It is a hover state on an editing tile, covered in States.

#### Editing

Set with the `editing` prop. If you leave it out, you get `false`.

| **Variant** | **When to use** |
| --- | --- |
| | **View (`false`, default)** Use when people are using the dashboard, not arranging it. |
| | **Edit (`true`)** Use when the dashboard is in edit mode, so people can move, resize, remove, or act on the block. |

#### Hidden

Set with the `hidden` prop. If you leave it out, you get `false`. `hidden` can be combined with `editing`.

| **Variant** | **When to use** |
| --- | --- |
| | **Visible (`false`, default)** Use when the block is visible to students. |
| | **Hidden (`true`)** Use when the block is hidden from students. Keep the badge and the dashed border together. |

#### Active

Set with the `active` prop. If you leave it out, the tile is not in the Active look. Pass `move` or `resize` after a handle is picked up.

`active` on its own only gives the stronger border and shadow. Direction arrows appear after a click, Enter, or Space pickup on that handle, not during a pointer drag, and not from `active` alone.

| **Variant** | **When to use** |
| --- | --- |
| | **Active (`move` or `resize`)** Use while the tile is picked up to move or resize. Both values share the same tile look. |

### Guidelines

#### Content guidelines

Board tile text names the block and its controls. The block supplies its own content for the Content area.

##### Title

* The title is required. Use the block's name, such as "Timeline".
* Use sentence case.
* Keep it short enough to read on one line. A long title truncates, as Layout and sizing describes.
* MUST NOT use a generic label such as "Block title" or "Untitled".

| Rule | Image | Caption | Description |
| :--- | :--- | :--- | :--- |
| Do | | | MUST use the block's name as the title. |
| Don't | | | MUST NOT use a generic title such as "Block title". |

##### Hidden badge

* Use the established label "Hidden from students", supplied in `labels.hidden`.
* Don't shorten it to "Hidden" if that hides who it is hidden from.

##### Actions

* Name Remove after the block, such as "Remove Timeline", supplied in `labels.remove`.
* Name the actions menu after the block, such as "Timeline actions", supplied in `labels.actions`.
* Write each menu item as a specific action, such as "Configure Timeline block". For button and menu item wording, follow the Button and Dropdown content guidelines.

##### Move handle and Resize handle

* MUST name the handles after the same block as the title: "Move Timeline" and "Resize Timeline", supplied in `labels.move` and `labels.resize`.
* Include short instructions in `labels.moveInstructions` and `labels.resizeInstructions` that tell people how to pick up, move or resize, drop, and cancel.

#### Placement

Board tile belongs on the Flexible dashboard board. It fills the grid area the board gives it. Column and row spans belong to the board layout, not to the tile.

| Rule | Image | Caption | Description |
| :--- | :--- | :--- | :--- |
| Do | | | MUST use Board tile only on the Flexible dashboard board. |
| Don't | | | MUST NOT use Board tile as a course card or other content card off the board. |

#### Accessibility guidelines

##### Colour and contrast

* Title, badge, and control text MUST meet a 4.5:1 contrast ratio against the tile surface.
* Hidden content is dimmed only as far as default text can still meet 4.5:1.
* MUST keep the Hidden from students badge and the dashed border when a block is hidden. MUST NOT rely on colour or opacity alone.

##### Focus

* Focus lands on the handle or header control, not on the tile itself.
* The focus ring MUST stay visible on the backgrounds used in the layout. It shows for keyboard focus only, not while pointing or dragging.

##### Labelling

* A visible title is required. It is the block's name for people, and the name used in the handle labels.
* Accessible names are required for the Move handle, the Resize handle, Remove, and the actions menu. How to word them is in Content guidelines.

### Related

##### Used with

**Button**

Used for Remove and for the direction buttons around an active handle.

**Dropdown**

Used for the block actions menu in the header.

**Badge**

Used for the Hidden from students badge.

**Tooltip**

Used to name a handle when the pointer is over it.

## Specs

### Anatomy

1. **Move handle** (Optional, when `editing` is true): a vertical grip at the start of the header. Starts a move.
2. **Title**: the visible name of the block. Always required.
3. **Hidden badge** (Optional, when `hidden` is true): the Hidden from students badge in the header.
4. **Actions** (Optional, when `editing` is true): Remove, and the block actions menu, at the end of the header.
5. **Content**: the slot that holds the block's own markup. The tile doesn't restyle it.
6. **Resize handle** (Optional, when `editing` is true): a corner grip with 2 diagonal lines. Starts a resize from the bottom end corner.

### States

Board tile is interactive. It has no disabled state.

| **Variant** | **State** |
| --- | --- |
| | **View** The resting state when the dashboard is not being edited. The tile shows the title and content, with no handles or editing actions. |
| | **Edit** Triggered when `editing` is true. The header shows the Move handle, Remove, and the actions menu, and the Resize handle appears in the corner. |
| | **Edit hover** Triggered when the pointer is over an editing tile that is not Active or Hidden. The tile border changes. Each handle responds only when the pointer is on that handle. |
| | **Active** Triggered when the tile is picked up to move or resize. The tile uses a stronger border and shadow, with no tilt or scale. |
| | **Hidden** Triggered when `hidden` is true. The tile uses a dashed border, the Hidden from students badge, and dimmed content. Editing controls still follow `editing`. |

#### Handle types

The Move and Resize handles are part of Board tile. They are not a separate component, and they are not MDS Buttons: they have no background or hover fill.

Use Move at the start of the header and Resize in the bottom end corner. Both handles share Rest, Hover, Focus, and Active. Resize uses a corner grip, and its pointer cursor is `nwse-resize` (or `nesw-resize` in right-to-left).

| **Variant** | **State** |
| --- | --- |
| | **Rest** The handle's resting state. The icon uses the muted colour. |
| | **Hover** Triggered when the pointer is on that handle only, not when the pointer is over the rest of the tile. The icon uses the default colour. |
| | **Focus** Triggered by keyboard focus. A focus ring appears. It does not appear while pointing or dragging. |
| | **Active** Triggered after a click, Enter, or Space pickup. Four secondary, icon-only direction buttons appear around the handle. They do not appear during a pointer drag. |

##### Resize handle

The states match the Move handle. Resize uses a corner grip, and the pointer cursor is `nwse-resize` (or `nesw-resize` in right-to-left).

| **Variant** | **State** |
| --- | --- |
| | **Rest** The handle's resting state. The icon uses the muted colour. |
| | **Hover** Triggered when the pointer is on that handle only, not when the pointer is over the rest of the tile. The icon uses the default colour. |
| | **Focus** Triggered by keyboard focus. A focus ring appears. It does not appear while pointing or dragging. |
| | **Active** Triggered after a click, Enter, or Space pickup. Four secondary, icon-only direction buttons appear around the handle. They do not appear during a pointer drag. |

### Layout and sizing

Board tile fills the grid area the board gives it. It has no named size variants, and it has no minimum or maximum width or height of its own.

The title stays on one line and truncates with an ellipsis if it doesn't fit. Content in the Content area wraps, and the area scrolls if it overflows. Nothing on the tile scrolls horizontally.

The Move and Resize handle hit area is 24px (`--mds-scale-800`).

### Behaviour

When `editing` is false, the tile is not interactive beyond whatever the block puts in the Content area.

When `editing` is true, the Move handle, Resize handle, Remove, and the actions menu appear. The header cursor is `grab`.

When the pointer enters an editing tile that is not Active or Hidden, the tile border changes. When the pointer enters a handle, only that handle uses its hover look. The Move cursor is `grab`. The Resize cursor is `nwse-resize`, or `nesw-resize` in right-to-left. While a handle or header drag is held, the cursor is `grabbing`.

When the pointer presses the header or the Move handle and moves 4px or more, a move drag starts. Presses on buttons, links, and other header controls don't start a drag. When the pointer presses the Resize handle and moves 4px or more, a resize drag starts. A press that doesn't travel 4px is a click, not a drag.

When a handle is clicked, or receives Enter or Space, the tile is picked up and the direction buttons appear around that handle. When a direction button is pressed, or an arrow key is pressed while the handle is picked up, the tile requests a move or a resize in that direction. When Enter or Space is pressed again, or the handle loses focus, the tile is dropped. When Escape is pressed, the pickup is cancelled and the tile returns to its previous place.

When the tile has just been dropped, it plays a short move into place. An outline animation plays with that move. When reduced motion is requested, the outline is not rendered, and the tile can still move into place.

Touch press-and-hold before a drag is owned by the dashboard, not by Board tile. Grid placement, drag coordinates, and any remove confirmation or undo are also owned by the dashboard. Board tile only calls `onRemove` when Remove is pressed.

The handle tooltip is hidden while the handle is pressed, so it doesn't cover the up arrow.

### Responsive behaviour

Board tile doesn't change at any breakpoint. The board layout owns how many columns are shown, and the tile keeps filling the area it is given.
