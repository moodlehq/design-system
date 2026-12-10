---
applyTo: 'components/**,index.ts,index.tsx'
---

# Design System Component Index

Quick reference for AI agents and developers.

## Components

| Component       | Purpose                                                                                                             | Key props                                                                                                            |
| --------------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| ActivityIcon    | Activity/resource/file icon with semantic category styling                                                          | icon, category, size, container                                                                                      |
| Alert           | Persistent inline status banner with semantic variants and optional actions/dismiss                                 | type, title, message, isDismissible, isActionable                                                                    |
| Avatar          | Circular user/entity identity display — photo or initials                                                           | type, size, initials, imageSrc, imageAlt                                                                             |
| Badge           | Short status, metadata, or count labels                                                                             | type, contrast, style, icon, label                                                                                   |
| BoardTile       | Frame for one Flexible dashboard block, with edit-mode move and resize handles                                      | title, content, labels, editing, hidden, interaction, onInteraction                                                  |
| Breadcrumb      | Hierarchical page trail with truncation and overflow support                                                        | items, ariaLabel, overflowAriaLabel                                                                                  |
| Button          | Primary and secondary actions                                                                                       | variant, size, disabled, startIcon, endIcon                                                                          |
| Checkbox        | Independent multi-select controls                                                                                   | checked, label, disabled, invalid, indeterminate                                                                     |
| Choicebox       | Single-select options as larger, card-style choices (icon + label + supporting text)                                | checked, label, disabled, invalid                                                                                    |
| CloseButton     | Icon-only dismiss action for temporary UI surfaces                                                                  | size, disabled, ariaLabel                                                                                            |
| Combobox        | Search field with a filterable option list; pick one or several values saved with a form (not Select/Dropdown)      | label, options, multiple, value, onValueChange, loading, clearLabel, showOptionsLabel, removeLabel                   |
| Dropdown        | Composable trigger + menu container for action, select, expandable, and multiselect items                           | label, variant, appearance, size, open, children                                                                     |
| FavouriteButton | Icon button to mark/unmark items as favourites                                                                      | checked, size, disabled, ariaLabel                                                                                   |
| Input           | Single-line text input with label, supporting text, and validation feedback for non-password text-like values       | type, label, invalid, invalidFeedback, supportingText                                                                |
| Link            | Anchor element with variant and optional icon support                                                               | label, variant, disabled, startIcon, endIcon                                                                         |
| Modal           | Dialog over the page for one short, focused task (confirm, small form, choice); controlled, no size prop            | open, onClose, title, closeAriaLabel, primaryAction, secondaryAction, footerContent, role, children                  |
| NavPill         | Compact pill-style navigation link for section switching                                                            | label, active, disabled, href, ariaLabel                                                                             |
| Pagination      | Page navigation control                                                                                             | totalPages, currentPage, onPageChange, ariaLabel                                                                     |
| PasswordInput   | Single-line password input built on Input, with a lock icon and show/hide visibility toggle                         | label, invalid, invalidFeedback, supportingText, passwordToggleShowLabel, passwordToggleHideLabel                    |
| ProgressBar     | Visual progress indicator with status and label variants                                                            | value, min, max, status, labelVariant, title                                                                         |
| SearchInput     | Search field (`type="search"`) with magnifier and clear button — never Input with a magnifier icon                  | label, invalid, invalidFeedback, supportingText, clearLabel, onDebouncedChange, debounceMs, landmark                 |
| Radio           | Single-select options in a compact list (native radio input, label only)                                            | checked, label, disabled, invalid                                                                                    |
| RadioGroup      | Labelled field for choosing exactly one of 2 to 5 options (wraps Radio)                                             | label, options (per-option disabled), value, orientation, required, invalid, invalidFeedback, supportingText         |
| Select          | Native `<select>` form field for picking one value from a short, fixed list — not Dropdown, Combobox, or Choicebox  | options, label, invalid, invalidFeedback, supportingText, required                                                   |
| Spinner         | Non-interactive loading indicator for waits of unknown length (not ProgressBar, which needs a known total)          | labelText, showLabel, size, appearance, delay                                                                        |
| Switch          | Binary toggle control for on/off settings                                                                           | checked, label, disabled, onChange                                                                                   |
| Tag             | Compact removable or link token for labelling, categorising, or representing a selected value (person or otherwise) | content, type, disabled; link: href, variant; removable: onRemove, removeLabel, username, email, institution, avatar |
| Textarea        | Multi-line plain-text input with label, supporting text, counter, and validation — not a rich text editor           | label, invalid, invalidFeedback, supportingText, showCounter, resizable                                              |
| Tooltip         | Contextual label anchored to a trigger element                                                                      | label, placement, variant, children                                                                                  |

## Dropdown Subcomponents

Use these as building blocks inside `Dropdown` and `DropdownMenu`.

| Subcomponent            | Purpose                                                                     | Key props                                |
| ----------------------- | --------------------------------------------------------------------------- | ---------------------------------------- |
| DropdownTrigger         | Trigger button that opens/closes the menu panel.                            | label, variant, appearance, size, open   |
| DropdownMenu            | Menu container that hosts dropdown items.                                   | children                                 |
| DropdownItemAction      | Standard clickable action item (button or link behavior).                   | label, href, variant, startIcon, endIcon |
| DropdownItemSelect      | Single-select item with selected state (`menuitemradio` semantics).         | label, selected                          |
| DropdownItemMultiselect | Multi-select item with checked state (`menuitemcheckbox` semantics).        | label, checked                           |
| DropdownItemExpandable  | Item that opens a nested submenu.                                           | label, children                          |
| DropdownItemHeader      | Non-interactive section heading within the menu.                            | label                                    |
| DropdownItemDivider     | Visual separator between groups of items.                                   | -                                        |
| DropdownItemCustom      | Wrapper for custom menu content when built-in item variants are not enough. | children                                 |
| DropdownItemGroup       | Semantic grouping container for related menu items.                         | label, children                          |

## Component Links

- [ActivityIcon implementation](../../components/activity-icon/ActivityIcon.tsx)
- [ActivityIcon stories](../../components/activity-icon/ActivityIcon.stories.tsx)
- [Alert implementation](../../components/alert/Alert.tsx)
- [Alert stories](../../components/alert/Alert.stories.tsx)
- [Avatar implementation](../../components/avatar/Avatar.tsx)
- [Avatar stories](../../components/avatar/Avatar.stories.tsx)
- [Breadcrumb implementation](../../components/breadcrumb/Breadcrumb.tsx)
- [Breadcrumb stories](../../components/breadcrumb/Breadcrumb.stories.tsx)
- [Badge implementation](../../components/badge/Badge.tsx)
- [Badge stories](../../components/badge/Badge.stories.tsx)
- [BoardTile implementation](../../components/board-tile/BoardTile.tsx)
- [BoardTile stories](../../components/board-tile/BoardTile.stories.tsx)
- [Button implementation](../../components/button/Button.tsx)
- [Button stories](../../components/button/Button.stories.tsx)
- [Checkbox implementation](../../components/checkbox/Checkbox.tsx)
- [Checkbox stories](../../components/checkbox/Checkbox.stories.tsx)
- [Choicebox implementation](../../components/choicebox/Choicebox.tsx)
- [Choicebox stories](../../components/choicebox/Choicebox.stories.tsx)
- [CloseButton implementation](../../components/close-button/CloseButton.tsx)
- [CloseButton stories](../../components/close-button/CloseButton.stories.tsx)
- [Dropdown implementation](../../components/dropdown/Dropdown.tsx)
- [Dropdown stories](../../components/dropdown/Dropdown.stories.tsx)
- [DropdownTrigger implementation](../../components/dropdown/DropdownTrigger.tsx)
- [DropdownTrigger stories](../../components/dropdown/DropdownTrigger.stories.tsx)
- [DropdownMenu implementation](../../components/dropdown/Dropdown.tsx)
- [DropdownItemAction implementation](../../components/dropdown/DropdownItemAction.tsx)
- [DropdownItemAction stories](../../components/dropdown/DropdownItemAction.stories.tsx)
- [DropdownItemSelect implementation](../../components/dropdown/DropdownItemSelect.tsx)
- [DropdownItemSelect stories](../../components/dropdown/DropdownItemSelect.stories.tsx)
- [DropdownItemMultiselect implementation](../../components/dropdown/DropdownItemMultiselect.tsx)
- [DropdownItemMultiselect stories](../../components/dropdown/DropdownItemMultiselect.stories.tsx)
- [DropdownItemExpandable implementation](../../components/dropdown/DropdownItemExpandable.tsx)
- [DropdownItemExpandable stories](../../components/dropdown/DropdownItemExpandable.stories.tsx)
- [DropdownItemHeader implementation](../../components/dropdown/DropdownItemHeader.tsx)
- [DropdownItemHeader stories](../../components/dropdown/DropdownItemHeader.stories.tsx)
- [DropdownItemDivider implementation](../../components/dropdown/DropdownItemDivider.tsx)
- [DropdownItemDivider stories](../../components/dropdown/DropdownItemDivider.stories.tsx)
- [DropdownItemCustom implementation](../../components/dropdown/DropdownItemCustom.tsx)
- [DropdownItemCustom stories](../../components/dropdown/DropdownItemCustom.stories.tsx)
- [DropdownItemGroup implementation](../../components/dropdown/DropdownItemGroup.tsx)
- [DropdownItemGroup stories](../../components/dropdown/DropdownItemGroup.stories.tsx)
- [FavouriteButton implementation](../../components/favourite-button/FavouriteButton.tsx)
- [FavouriteButton stories](../../components/favourite-button/FavouriteButton.stories.tsx)
- [Input implementation](../../components/input/Input.tsx)
- [Input stories](../../components/input/Input.stories.tsx)
- [Link implementation](../../components/link/Link.tsx)
- [Link stories](../../components/link/Link.stories.tsx)
- [NavPill implementation](../../components/nav-pill/NavPill.tsx)
- [NavPill stories](../../components/nav-pill/NavPill.stories.tsx)
- [Pagination implementation](../../components/pagination/Pagination.tsx)
- [Pagination stories](../../components/pagination/Pagination.stories.tsx)
- [PasswordInput implementation](../../components/input/PasswordInput.tsx)
- [PasswordInput stories](../../components/input/PasswordInput.stories.tsx)
- [SearchInput implementation](../../components/input/SearchInput.tsx)
- [SearchInput stories](../../components/input/SearchInput.stories.tsx)
- [ProgressBar implementation](../../components/progress-bar/ProgressBar.tsx)
- [ProgressBar stories](../../components/progress-bar/ProgressBar.stories.tsx)
- [Radio implementation](../../components/radio/Radio.tsx)
- [Radio stories](../../components/radio/Radio.stories.tsx)
- [RadioGroup implementation](../../components/radio/RadioGroup.tsx)
- [RadioGroup stories](../../components/radio/RadioGroup.stories.tsx)
- [Select implementation](../../components/select/Select.tsx)
- [Select stories](../../components/select/Select.stories.tsx)
- [Spinner implementation](../../components/spinner/Spinner.tsx)
- [Spinner stories](../../components/spinner/Spinner.stories.tsx)
- [Switch implementation](../../components/switch/Switch.tsx)
- [Switch stories](../../components/switch/Switch.stories.tsx)
- [Tag implementation](../../components/tag/Tag.tsx)
- [Tag stories](../../components/tag/Tag.stories.tsx)
- [Textarea implementation](../../components/textarea/Textarea.tsx)
- [Textarea stories](../../components/textarea/Textarea.stories.tsx)
- [Tooltip implementation](../../components/tooltip/Tooltip.tsx)
- [Tooltip stories](../../components/tooltip/Tooltip.stories.tsx)

## Working Rules

- Prefer existing component patterns before introducing new abstractions.
- Use published MDS tokens through CSS variables only; avoid hardcoded design values.
- Treat generated token outputs as read-only and update only source token flows.
- Keep Storybook variants and tests aligned with component API changes.
- Use `RadioGroup` whenever radio options answer one question — it renders the `Radio`s itself from an `options` array and owns the label, required marker, info button, supporting/error text, and spacing. Don't lay out loose `Radio`s by hand. Keep it to 2 to 5 options: use `Select` for 6 or more, `Checkbox` for multiple choices, and `Switch` for a single on/off setting.
- `Checkbox` and `NavPill` do not ship a group/layout wrapper — when multiple instances are rendered together, layout is supplied by the consumer (for example, a flex container + gap). See each component's stories for the reference pattern; do not invent a new wrapper component.
- `RadioGroup` and `Choicebox` both render single-select options but are not interchangeable: use `RadioGroup` for a plain list of text options, `Choicebox` for larger card-style options with an icon and/or supporting text.
- Use `BoardTile` for one block on the Flexible dashboard board. It frames the block title and content, and while `editing` is set it shows the move handle, resize handle, remove button, and actions menu. Dragging the header (4px, ignoring controls) reports a `dragstart` event with `source: 'header'` through `onInteraction`. Don't use it as a general page card, course card, or content card, and don't use it to place blocks on the grid — that stays with the dashboard. The handles are not `Button`s. The remove control and the direction buttons around a picked-up handle are.
- **Badge is never interactive. If it links or removes, it's a Tag.** A static badge rendered beside a link is a layout pattern, not an interactive component — do not wrap a `Badge` in an anchor or add a click handler to it. Use `Tag` (`type="link"` or `type="removable"`) whenever the element should navigate or be dismissed. `Tag` nests the existing `Avatar` and `CloseButton` components and shares `Badge`'s surface tokens rather than redrawing either.
- Use `Alert` for a persistent, in-flow message tied to the current page or section: the outcome of an action someone may want to reference, something that needs attention, or a warning or error that must stay visible until acted on or dismissed. Don't use it for:
  - a brief confirmation that doesn't need to stay on the page → a toast (MDS has no Toast yet; flag the need rather than using `Alert` with auto-dismiss);
  - a validation error on a single form field → the field's own `invalid` / `invalidFeedback` (for example `Input`, `Textarea`);
  - a high-priority message that blocks the user until they confirm → a modal dialog (none in MDS yet).
- `Alert` never auto-dismisses; only the dismiss button, or navigating away, removes it.
- Use `Breadcrumb` to show where a page sits in a hierarchy of 2 or more levels, so users can jump back to any parent page. Don't use it for:
  - moving between unrelated top-level sections → tabs or `NavPill`;
  - stepping through pages in a sequence → `Pagination`;
  - a page with only one level of hierarchy → nothing to show (the component renders nothing with fewer than 2 items).
- `Breadcrumb` renders its own separators: the "/" between items is a CSS `::before` on each item after the first, hidden from screen readers. Never add a separator element, character, or icon to the `items` labels or around the component. Pass only `{ label, href }` objects — the last item is always the current page, rendered as plain text with `aria-current="page"`, so don't give it an `href` or wrap it in a link.
- `Textarea` is a plain-text field for multi-line free text (comments, descriptions, feedback). Use `Input` for single-line values. It is not a rich text editor — it has no toolbar, formatting, or HTML output:
  - When content needs formatting, links, images, or embedded media, use Moodle's own editor (the editor API, e.g. TinyMCE). MDS doesn't provide an editor component — don't build one by adding formatting controls around `Textarea`.
  - Don't treat an editor field as a `Textarea` because its markup looks the same. The editor mounts on its own `<textarea class="form-control">`, and a site setting can switch a field between the two, but only the plain-text field is `Textarea`.
- Choosing between `Input`, `Textarea`, `SearchInput`, and a combobox — ask: **after the user types, do they pick a row from a list, and does that pick get saved with the form?**
  - No to both → `SearchInput`. The query finds or filters content shown elsewhere, even when results update as you type.
  - Yes to both → `Combobox`. Never compose `SearchInput` or `Input` with a `Dropdown` menu beneath it.
  - The menu is opened by a button and runs an action or sets a view setting, with nothing saved with a form → `Dropdown`.
  - A short fixed list people can scan without typing → `Select`, not `Combobox`. If people can't or don't need to type, it isn't a combobox.
  - Not picked from a list, but saved with the form → `Input` (or `PasswordInput` when it must be masked); `Textarea` when it spans multiple lines.
- `Select` and `Dropdown` both look like "a dropdown" but are not interchangeable — ask: **does the chosen value submit with a form?**
  - Yes, one value from a short fixed list → `Select` (native `<select>`, OS-drawn option list, plain-text options only).
  - No — the trigger runs an action or reflects a view setting such as sort order → `Dropdown`.
  - 2–5 options people should see at once → `Radio`; options that need an icon or description → `Choicebox`; a single on/off choice → `Switch`.
  - A list long enough that typing to filter helps, or more than one value → `Combobox`. Never add search or `multiple` to `Select`.
- `Select` always shows a chosen option. For "nothing chosen yet", pass an instructional first option with `value: ''` (e.g. "Select a country") together with `required`, so native validation fails until a real choice is made. Never pass `children`; options go in the `options` prop (`{ value, label }` or `{ label, options }` groups).
- `Spinner` uses `showLabel`, not the `hideLabel` that form fields use. That's deliberate: a form field's visible label is the rule, but a spinner usually sits inside or beside something that already says what's happening (a button, a row, a field), so its label is visually hidden by default. `labelText` is always required, so the spinner is announced either way. Pass `showLabel` for `size="lg"` (always, per ZeroHeight; a dev warning fires otherwise) and for standalone or long waits.
  - `delay` is a boolean, not a duration: it holds the spinner back about 300ms so quick loads don't flash. Use it for content loading in a region or on a page; leave it off when the spinner responds to something the person just did (e.g. a button's pending state), which should show immediately. Unmount the spinner when the load finishes. There is no minimum display time once it shows, so if loads often finish just after the delay, keep it on screen briefly in your own code.
- `Combobox` is the search field plus its option list, as one component. It nests `SearchInput`, so the magnifier, clear button and field styling come from there — don't restyle them:
  - Pass `options` (`{ value, label, username?, email?, institution?, avatar?, disabled? }`). A person picker is a `Combobox` with person options, not a separate component. Keep the same supporting fields on for every option so rows stay the same height.
  - `multiple` keeps the menu open after each choice; chosen values show as removable `Tag`s and the chevron becomes the clear button. Without it, choosing replaces the value and closes the menu. Already-chosen options are left out of the menu.
  - Values are read through `value` / `defaultValue` / `onValueChange`. Without `multiple` they are a single option `value` (`string`, or `null` for none); with `multiple` they are an array of option `value`s. Pass `name` to submit each chosen value as its own hidden input; the typed text is never submitted. For PHP-backed Moodle forms with `multiple`, name it `field[]` so every value arrives, not just the last.
  - Long lists render a page of rows (100) at a time, adding another as the user scrolls or arrows near the end, so a few thousand options stay responsive; the full count is still announced. For sets much larger than that, search on the server instead (next point).
  - For server-driven options, control the text with `inputValue` / `onInputChange`, set `loading` while fetching, and pass `filterOptions={(options) => options}` so the built-in filter doesn't re-filter the server's answer. The built-in filter ignores case and accents and matches anywhere in the label, username, email or institution (label matches rank first). To decide matching or ordering yourself (match other fields, fuzzy search, exact or prefix-only), pass `filterOptions={(options, inputValue) => ...}`; it receives the options not yet chosen and the typed text, returns the options to show, and replaces the built-in filter entirely.
  - Every user-facing string is a prop with no English default: `label`, `clearLabel`, `showOptionsLabel`, `loadingLabel`, and the formatters `removeLabel(name)`, `noResultsLabel(query)` and `resultsAnnouncement(count)`. The placeholder should say what people can search by, never repeat the label.
  - Typed text that doesn't match an option is cleared when the field loses focus; it never becomes a value on its own. Show the field's validation with `invalid` / `invalidFeedback`.
- A search field is `SearchInput`, which renders `<input type="search">`. Never build one from `Input` with a magnifying-glass `startIcon` — that reports as a plain text field, not a searchbox. Moodle's own templates mostly use `type="text"` for search, so don't copy them.
- Pass `landmark` to `SearchInput` only for a page- or site-level search. Leave it off for filters in tables, toolbars, or panels, and when the field is already inside `<search>` or `<form role="search">`.
- This package does not bundle font files. `--mds-font-family-base` resolves to `Noto Sans` with no fallback chain — the consuming application must load Noto Sans itself (see the README "Fonts" section) or text will fall back to the browser default with no build-time warning.

## Documentation Routing

- Per-component guidance: `docs/guidance/components/<slug>.md` (map: `llms.txt`, `docs/guidance/index.md`).
- Optional extra for HQ: ZeroHeight MCP lookups.
- Scoped instruction files and this index cover code conventions.
