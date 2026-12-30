import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  HTMLProps,
  ReactElement,
  ReactNode,
  PointerEvent as ReactPointerEvent,
  Ref,
} from 'react';
import {
  forwardRef,
  isValidElement,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type {
  DragHandleDetail,
  DragHandleMode,
} from '../_internal/DragHandle.js';
import { DRAG_THRESHOLD, DragHandle } from '../_internal/DragHandle.js';
import { Badge } from '../badge/index.js';
import { Button } from '../button/index.js';
import {
  Dropdown,
  DropdownItemAction,
  DropdownTrigger,
} from '../dropdown/index.js';
import { Tooltip } from '../tooltip/index.js';

export type BoardTileInteraction = DragHandleMode;

/**
 * What the tile is doing, set by the dashboard from `onInteraction`.
 * - `picked`: a handle was picked up by a click, Enter or Space. Figma Active,
 *   with the direction buttons around the handle.
 * - `dragging`: a pointer drag is in progress. Figma Active without the
 *   direction buttons, the grabbing cursor, and no transitions.
 * - `dropped`: the tile has just been dropped. It plays the move into place and
 *   the outline once, then ends them itself, except with reduced motion where
 *   it plays nothing. `mode` is the handle that was dropped. Leaving it set is
 *   fine while nothing else happens: it does not replay on re-render. Clear it
 *   when the tile is picked up or dragged again. If it is still set when that
 *   interaction ends or is cancelled, the drop plays again.
 */
export type BoardTilePhase = 'picked' | 'dragging' | 'dropped';

export interface BoardTileState {
  /** The handle the interaction belongs to. */
  mode: BoardTileInteraction;
  /**
   * For `dropped` only. A drop plays when the phase becomes `dropped`, so
   * change `key` to play another drop while it is already `dropped`, for
   * example a block added onto the grid straight after another landed.
   * - Equal `key`s never replay. Re-rendering with the same `dropped` does not.
   * - A drop also plays when `mode` changes, and after any other phase in
   *   between (`picked` or `dragging`, or `null`).
   * - `key` is ignored for `picked` and `dragging`.
   * - `undefined` and `''` count as the same, and `0` is an ordinary value.
   */
  key?: string | number;
  phase: BoardTilePhase;
}

/**
 * Everything the tile reports, as one event. `source` says how it happened,
 * so a deliberate drop can be told from focus simply leaving the handle.
 */
export type BoardTileEvent =
  /** A handle was picked up without a drag. Set `interaction` to `picked`. */
  | {
      type: 'activate';
      mode: BoardTileInteraction;
      source: 'keyboard' | 'pointer' | 'assistive';
    }
  /**
   * The picked-up handle was dropped: Enter, Space, a second press, or focus
   * leaving the handle (`blur`). Losing focus is a drop by design, so the
   * behaviour is the same in every dashboard: Tab, a click elsewhere, or
   * pressing the other handle all commit the pickup. It is not a cancel. The
   * tile stays wherever it was moved to, so treat `blur` like any other
   * `commit`, and clear `picked` before any slow work such as saving.
   *
   * Apply the layout the pickup produced at the same time as clearing
   * `picked`, and save afterwards, reverting if the save fails. If only
   * `picked` is cleared, the tile snaps back to its old position until the
   * save finishes.
   */
  | {
      type: 'commit';
      mode: BoardTileInteraction;
      source: 'keyboard' | 'pointer' | 'blur';
    }
  /** Escape cancelled the pickup. Put the tile back where it was. */
  | { type: 'cancel'; mode: BoardTileInteraction }
  /**
   * An arrow key or direction button. `horizontal` is -1 for screen left and 1
   * for screen right, `vertical` is -1 for up and 1 for down. The dashboard
   * interprets these against the grid, including RTL columns.
   */
  | {
      type: 'direction';
      mode: BoardTileInteraction;
      horizontal: number;
      vertical: number;
      source: 'keyboard' | 'button';
    }
  /**
   * A press moved at least 4px, so it is a drag and not a click. `event` is the
   * press that started it. `source` is `handle` for the move or resize handle,
   * or `header` for the header background or title while editing (mode is then
   * `move`). Presses on buttons and links in the header are ignored.
   *
   * Pressing the other handle, or the header, while a handle is picked up
   * reports that pickup's `commit` (`blur`) first. The `dragstart` is then held
   * until `interaction` is no longer `picked`, so a host can finish handling
   * the commit before the drag begins. It is dropped if the press ends first.
   * A header press also reports the `commit` when it never becomes a drag.
   *
   * It is sent for every pointer type. `event.pointerType` says `mouse`,
   * `touch` or `pen`. A touch swipe that starts on a handle can be taken by the
   * browser as a scroll (the handles use `touch-action: manipulation`), so a
   * host decides whether touch starts a drag or uses a tap to pick up and the
   * direction buttons.
   */
  | {
      type: 'dragstart';
      mode: BoardTileInteraction;
      event: PointerEvent;
      source: 'handle' | 'header';
    };

export interface BoardTileLabels {
  /** Accessible name of the move handle. Caller-supplied, for example a translated "Move {name}". */
  move: string;
  /** Accessible name of the resize handle. Caller-supplied, for example a translated "Resize {name}". */
  resize: string;
  /** Visually hidden instructions announced with the move handle. */
  moveInstructions: string;
  /** Visually hidden instructions announced with the resize handle. */
  resizeInstructions: string;
  /** Accessible name of the upward direction button. */
  up: string;
  /** Accessible name of the downward direction button. */
  down: string;
  /** Accessible name of the left direction button. Screen left, including in RTL. */
  left: string;
  /** Accessible name of the right direction button. Screen right, including in RTL. */
  right: string;
  /** Accessible name of the group of move direction buttons. */
  moveControls: string;
  /** Accessible name of the group of resize direction buttons. */
  resizeControls: string;
  /** Visible label of the hidden-from-students badge. */
  hidden: string;
  /** Accessible name of the remove button. */
  remove: string;
  /** Accessible name of the block actions menu. */
  actions: string;
}

export interface BoardTileAction {
  /** Stable identity for the action. */
  id: string;
  /** Visible action label. Caller-supplied translated string. */
  label: string;
  /**
   * When set, the action renders as a real link (`<a href>`). Its click
   * bubbles as a normal click event, so a handler on `document` sees it, and
   * `onClick` does not stop the navigation. `onClick` gets no event, so a host
   * that needs to cancel the navigation does it in a delegated handler.
   */
  href?: string;
  /** Called when the action is chosen. */
  onClick?: () => void;
  /** Visual tone inside the menu. Defaults to `default`. */
  variant?: 'default' | 'danger';
  /** Optional leading icon. Must be an `<i>` or `<svg>` element. */
  icon?: ReactElement<'i' | 'svg'>;
  /**
   * Extra `data-*` attributes for the menu item, for hooks the host reads from
   * the clicked element, such as a delegated click handler. Other names are
   * ignored: the item's role, name and behaviour stay the tile's.
   */
  attributes?: Record<`data-${string}`, string>;
}

export interface BoardTileProps extends Omit<
  HTMLAttributes<HTMLElement>,
  'children' | 'content' | 'title'
> {
  /**
   * Not rendered. Block markup belongs in `content`.
   * Typed as `never` so TypeScript rejects it; a runtime value still warns.
   *
   * Other props, including `data-*`, `style`, `className` and `id`, reach the
   * root `<section>`. The root also carries `data-phase` (`picked`, `dragging`
   * or `dropped`, from `interaction`) so tests can wait on it. It follows the
   * prop, not the animation, so it is set under reduced motion too, when the
   * `mds-board-tile--dropped` class is not.
   */
  children?: never;
  /** Visible block title. Caller-supplied translated string. Rendered as a heading. */
  title: string;
  /**
   * Block content. The tile does not restyle this slot.
   * Pass the block's own markup here. `children` are not rendered.
   */
  content?: ReactNode;
  /**
   * Accessible name for the tile when it should differ from `title`.
   * When omitted, the tile is named by its heading.
   */
  ariaLabel?: string;
  /**
   * Strings for every control the tile can show. Required even for view mode,
   * so turning editing or hidden on never falls back to English.
   */
  labels: BoardTileLabels;
  /** Shows the move handle, resize handle, remove button, and actions menu. */
  editing?: boolean;
  /** Hidden from students: dashed border, badge, and dimmed content. */
  hidden?: boolean;
  /**
   * What the tile is doing: `picked`, `dragging` or `dropped`, for one handle.
   * Omit or pass `null` at rest. Set it from `onInteraction` and clear it when
   * the pickup is cancelled. After a drop, set `dropped`: the tile plays the
   * drop once and ends it itself, so there is nothing to clear afterwards.
   */
  interaction?: BoardTileState | null;
  /** Block actions, excluding remove. Rendered in a Dropdown. Omit or pass `[]` to hide the menu. */
  actions?: BoardTileAction[];
  /** Shows the remove button and is called when it is pressed. */
  onRemove?: () => void;
  /**
   * Called for everything the tile does: pickup, drop, cancel, direction
   * moves and drag start. Switch on `event.type`.
   *
   * Focus leaving a picked-up handle is reported as `commit` with source
   * `blur`, the same as a deliberate drop. Clear `interaction` straight away
   * and do slow work (saving, announcing) afterwards. Pressing the other
   * handle sends this `commit` and then its `dragstart`, and a host that is
   * still saving would otherwise miss the drag. The tile holds that
   * `dragstart` until `interaction` is no longer `picked`, as a safety net.
   */
  onInteraction?: (event: BoardTileEvent) => void;
  /**
   * Caller-supplied text announced through a polite live region while a tile
   * is moved or resized. The wording is not decided in the design system.
   * The region is always rendered and is silent until this is set. If the page
   * already has its own live region for moves, announce through one of the
   * two, not both, or each move is read twice.
   */
  statusMessage?: string;
}

const allowedInteractions: BoardTileInteraction[] = ['move', 'resize'];
const allowedActionVariants: Array<NonNullable<BoardTileAction['variant']>> = [
  'default',
  'danger',
];

// Presses on these, inside the header, belong to the control rather than a drag.
const HEADER_CONTROLS =
  'button, a, input, select, textarea, label, [role="button"]';

const isIconElement = (el: unknown): el is ReactElement<'i' | 'svg'> =>
  isValidElement(el) && (el.type === 'i' || el.type === 'svg');

// The actions menu trigger, passed to Dropdown's `trigger` so the Tooltip can
// wrap the button itself: a Tooltip around the whole Dropdown would attach to
// its outer div. Dropdown clones this element with the ref and the menu's
// ARIA and click props, which are handed on to the button unchanged.
const ActionsTrigger = ({
  label,
  startIcon,
  ref,
  ...props
}: HTMLProps<HTMLElement> & {
  label: string;
  startIcon: ReactElement<'i' | 'svg'>;
  ref?: Ref<HTMLElement>;
}) => {
  const open = props['aria-expanded'] === true;
  const trigger = (
    // `props` are button props from Dropdown; HTMLProps<HTMLElement> is typed
    // wider (for example `type` is a string), so the cast only narrows the type. `aria-label` repeats
    // the Tooltip text on purpose: Tooltip then leaves it out of the
    // description and screen readers do not say it twice.
    <DropdownTrigger
      {...(props as ButtonHTMLAttributes<HTMLButtonElement>)}
      ref={ref as Ref<HTMLButtonElement>}
      label={label}
      aria-label={label}
      iconOnly
      appearance="subtle"
      startIcon={startIcon}
      open={open}
    />
  );
  // Without a label there is nothing to show, and Tooltip needs a string.
  if (!label) return trigger;
  // An open menu opens below the button, so the tooltip would stack on it.
  return (
    <Tooltip label={label} disabled={open}>
      {trigger}
    </Tooltip>
  );
};

const RemoveButton = ({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) => {
  const button = (
    <Button
      variant="secondary"
      size="lg"
      className="mds-board-tile-remove"
      aria-label={label}
      startIcon={<i className="fa-solid fa-minus" aria-hidden="true" />}
      onClick={onClick}
    />
  );
  // Same as ActionsTrigger: no text, no tooltip.
  return label ? <Tooltip label={label}>{button}</Tooltip> : button;
};

const prefersReducedMotion = (): boolean => {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

/**
 * A rounded rectangle traced clockwise from the middle of the top-left corner,
 * with pathLength 1 so the drop animation can move a dash as a fraction of the
 * outline. SVG coordinates stay physical in RTL.
 */
const outlinePath = (width: number, height: number, radius: number): string => {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  const inset = r * (1 - Math.SQRT1_2);
  const arc = (x: number, y: number) => `A ${r} ${r} 0 0 1 ${x} ${y}`;
  return [
    `M ${inset} ${inset} ${arc(r, 0)}`,
    `H ${width - r} ${arc(width, r)}`,
    `V ${height - r} ${arc(width - r, height)}`,
    `H ${r} ${arc(0, height - r)}`,
    `V ${r} ${arc(inset, inset)}`,
  ].join(' ');
};

const DropOutline = ({ onEnd }: { onEnd?: () => void }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const onEndRef = useRef(onEnd);
  useEffect(() => {
    onEndRef.current = onEnd;
  }, [onEnd]);

  useLayoutEffect(() => {
    const svg = svgRef.current;
    const tile = svg?.parentElement;
    if (!svg || !tile) return undefined;
    // One measurement when the outline mounts, so the stroke sits on the
    // tile's border. Any translate on the tile (a host sliding it into place)
    // is removed first, so the outline fits the tile's resting box, and the box
    // is snapped to device pixels. Not a resize loop.
    const style = getComputedStyle(tile);
    const transform = style.transform;
    const shift =
      transform &&
      transform !== 'none' &&
      typeof DOMMatrixReadOnly !== 'undefined'
        ? new DOMMatrixReadOnly(transform)
        : null;
    const box = tile.getBoundingClientRect();
    const left = box.left - (shift?.e ?? 0);
    const top = box.top - (shift?.f ?? 0);
    const ratio = window.devicePixelRatio || 1;
    const snap = (value: number) => Math.round(value * ratio) / ratio;
    const width = snap(left + box.width) - snap(left);
    const height = snap(top + box.height) - snap(top);
    const border = Number.parseFloat(style.borderTopWidth) || 0;
    const innerWidth = Math.max(0, width - border * 2);
    const innerHeight = Math.max(0, height - border * 2);
    svg.style.width = `${innerWidth}px`;
    svg.style.height = `${innerHeight}px`;
    svg.style.transform = `translate(${snap(left) - left}px, ${snap(top) - top}px)`;
    const radius = (Number.parseFloat(style.borderTopLeftRadius) || 0) - border;
    const path = outlinePath(innerWidth, innerHeight, radius);
    svg
      .querySelectorAll('path')
      .forEach((node) => node.setAttribute('d', path));

    // The slower piece ends the outline. A native listener is used because
    // the animation name has to be read in tests, where React does not
    // deliver animation events.
    const handleEnd = (event: Event) => {
      const name =
        'animationName' in event
          ? (event as { animationName?: string }).animationName
          : undefined;
      if (name === 'mds-board-tile-drop-spin-2') onEndRef.current?.();
    };
    svg.addEventListener('animationend', handleEnd);
    return () => svg.removeEventListener('animationend', handleEnd);
  }, []);

  return (
    <svg
      ref={svgRef}
      className="mds-board-tile-drop-outline"
      aria-hidden="true"
      focusable="false"
    >
      <path className="mds-board-tile-drop-outline-path" pathLength={1} />
      <path className="mds-board-tile-drop-outline-path" pathLength={1} />
    </svg>
  );
};

/**
 * Board tile is the frame for one block on the Flexible dashboard.
 * The dashboard keeps grid placement, drag coordinates, and persistence.
 */
export const BoardTile = forwardRef<HTMLElement, BoardTileProps>(
  function BoardTile(
    {
      title,
      content,
      ariaLabel,
      'aria-label': ariaLabelAttribute,
      labels,
      editing = false,
      hidden = false,
      interaction,
      actions,
      onRemove,
      onInteraction,
      statusMessage,
      className,
      id: idProp,
      children,
      ...props
    },
    ref,
  ) {
    const generatedId = useId();
    const id = idProp ?? generatedId;
    const titleId = `${id}-title`;
    const moveInstructionsId = `${id}-move-instructions`;
    const resizeInstructionsId = `${id}-resize-instructions`;
    const onInteractionRef = useRef(onInteraction);
    useEffect(() => {
      onInteractionRef.current = onInteraction;
    }, [onInteraction]);

    // `mode` is validated at runtime because consumers may pass a plain string.
    const validInteraction =
      interaction &&
      allowedInteractions.includes(interaction.mode as BoardTileInteraction)
        ? interaction
        : null;
    const dropped = validInteraction?.phase === 'dropped';
    const pointerDragging = validInteraction?.phase === 'dragging';
    // `picked` and `dragging` are Figma Active. `dropped` is not: the handle is
    // already released.
    const resolvedActive =
      validInteraction && !dropped ? validInteraction.mode : null;
    const showDirections = validInteraction?.phase === 'picked';

    // A drop plays once, when `dropped` is set (or its `key` changes), and the
    // tile ends it. Comparing against the last signal during render, rather
    // than in an effect, starts it in the same render. Anything else clears
    // it, so a new pickup cuts a drop short. Reduced motion plays nothing.
    const dropSignal = dropped
      ? `${validInteraction.mode}:${validInteraction.key ?? ''}`
      : null;
    const [seenDrop, setSeenDrop] = useState<string | null>(null);
    const [dropCount, setDropCount] = useState(0);
    const [dropPlaying, setDropPlaying] = useState(false);
    if (dropSignal !== seenDrop) {
      setSeenDrop(dropSignal);
      const play = dropSignal !== null && !prefersReducedMotion();
      setDropPlaying(play);
      // A new count remounts the outline, so a second drop restarts it.
      if (play) setDropCount((count) => count + 1);
    }

    if (import.meta.env.DEV) {
      if (interaction && !validInteraction) {
        console.warn(
          `[MDS BoardTile] Invalid interaction mode "${String(interaction.mode)}". Falling back to idle. Allowed: ${allowedInteractions.join(', ')}`,
        );
      }
      if (children != null) {
        console.warn(
          '[MDS BoardTile] `children` are not rendered. Pass block content through the `content` prop.',
        );
      }
      if (!title?.trim()) {
        console.warn(
          '[MDS BoardTile] `title` is required so the tile has a visible name.',
        );
      }
      const requiredWhenEditing: Array<keyof BoardTileLabels> = [
        'move',
        'resize',
        'moveInstructions',
        'resizeInstructions',
        'up',
        'down',
        'left',
        'right',
        'moveControls',
        'resizeControls',
      ];
      if (editing) {
        requiredWhenEditing.forEach((key) => {
          if (!labels?.[key]?.trim()) {
            console.warn(
              `[MDS BoardTile] labels.${key} is required when editing is true.`,
            );
          }
        });
      }
      if (hidden && !labels?.hidden?.trim()) {
        console.warn(
          '[MDS BoardTile] labels.hidden is required when hidden is true.',
        );
      }
      if (onRemove && !labels?.remove?.trim()) {
        console.warn(
          '[MDS BoardTile] labels.remove is required when onRemove is set.',
        );
      }
      if (actions?.length && !labels?.actions?.trim()) {
        console.warn(
          '[MDS BoardTile] labels.actions is required when actions are passed.',
        );
      }
    }

    // Starting a drag while a pickup is open first drops that pickup: pressing
    // the other handle blurs the picked one, and pressing the header is
    // reported as the same `commit` (see onHeaderPointerDown). A host that
    // saves on `commit` clears `interaction` only once that has finished, and
    // ignores a `dragstart` that arrives while a pickup is still open, so the
    // drag would be lost. The drag is therefore held until the pickup has
    // cleared, and dropped if the pointer is released first, as no press is
    // left to follow. Whether a pickup is open is read when the drag starts,
    // not when the press began: a host that clears it at once has already done
    // so by then, and nothing is left to wait for.
    const pickedMode =
      validInteraction?.phase === 'picked' ? validInteraction.mode : null;
    const pickedRef = useRef(pickedMode);
    const pendingDrag = useRef<{
      mode: BoardTileInteraction;
      event: PointerEvent;
      source: 'handle' | 'header';
      stop: () => void;
    } | null>(null);
    useEffect(() => {
      pickedRef.current = pickedMode;
      const pending = pendingDrag.current;
      if (pickedMode || !pending) return;
      pendingDrag.current = null;
      pending.stop();
      onInteractionRef.current?.({
        type: 'dragstart',
        mode: pending.mode,
        event: pending.event,
        source: pending.source,
      });
    }, [pickedMode]);
    useEffect(() => () => pendingDrag.current?.stop(), []);

    const startDrag = (
      mode: BoardTileInteraction,
      event: PointerEvent,
      source: 'handle' | 'header',
    ) => {
      const picked = pickedRef.current;
      // A handle drag only waits on the other handle's pickup. A header drag
      // waits on any pickup.
      const open = source === 'header' ? picked : picked && picked !== mode;
      if (!open) {
        onInteractionRef.current?.({ type: 'dragstart', mode, event, source });
        return;
      }
      pendingDrag.current?.stop();
      const stop = () => {
        window.removeEventListener('pointerup', discard);
        window.removeEventListener('pointercancel', discard);
      };
      const discard = () => {
        stop();
        pendingDrag.current = null;
      };
      pendingDrag.current = { mode, event, source, stop };
      window.addEventListener('pointerup', discard);
      window.addEventListener('pointercancel', discard);
    };

    // Adapts the handle's callbacks to the single event stream.
    const handleEvents = {
      onActivate: (
        mode: BoardTileInteraction,
        detail: DragHandleDetail<'keyboard' | 'pointer' | 'assistive'>,
      ) => onInteraction?.({ type: 'activate', mode, ...detail }),
      onCommit: (
        mode: BoardTileInteraction,
        detail: DragHandleDetail<'keyboard' | 'pointer' | 'blur'>,
      ) => onInteraction?.({ type: 'commit', mode, ...detail }),
      onCancel: (mode: BoardTileInteraction) =>
        onInteraction?.({ type: 'cancel', mode }),
      onDirection: (
        mode: BoardTileInteraction,
        horizontal: number,
        vertical: number,
        detail: DragHandleDetail<'keyboard' | 'button'>,
      ) =>
        onInteraction?.({
          type: 'direction',
          mode,
          horizontal,
          vertical,
          ...detail,
        }),
      onHandlePointerDown: (mode: BoardTileInteraction, event: PointerEvent) =>
        startDrag(mode, event, 'handle'),
    };

    const classes = ['mds-board-tile'];
    if (editing) classes.push('mds-board-tile--editing');
    if (hidden) classes.push('mds-board-tile--hidden');
    if (resolvedActive) {
      classes.push(
        'mds-board-tile--active',
        `mds-board-tile--${resolvedActive}`,
      );
    }
    if (dropPlaying) classes.push('mds-board-tile--dropped');
    if (pointerDragging) classes.push('mds-board-tile--dragging');
    if (className) classes.push(className);

    // A plain `aria-label` is honoured like `ariaLabel`; without this the
    // always-set aria-labelledby would win and silently ignore it.
    const requestedName = ariaLabel ?? ariaLabelAttribute;
    const accessibleName = requestedName?.trim() ? requestedName : undefined;
    const menuActions = actions ?? [];
    const directionLabels = {
      up: labels?.up ?? '',
      down: labels?.down ?? '',
      left: labels?.left ?? '',
      right: labels?.right ?? '',
    };

    const headerDragStop = useRef<(() => void) | null>(null);
    useEffect(() => () => headerDragStop.current?.(), []);

    const onHeaderPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
      if (!editing || event.button !== 0) return;
      const target = event.target;
      if (!(target instanceof Element) || target.closest(HEADER_CONTROLS)) {
        return;
      }
      event.preventDefault();
      // The press does not move focus (default prevented, so text is not
      // selected), so a picked-up handle would not blur. Pressing the header
      // is pressing elsewhere, which drops the pickup like any other press.
      const picked = pickedRef.current;
      if (picked) {
        onInteractionRef.current?.({
          type: 'commit',
          mode: picked,
          source: 'blur',
        });
      }
      const startX = event.clientX;
      const startY = event.clientY;
      const startEvent = event.nativeEvent;
      const stop = () => {
        headerDragStop.current = null;
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', stop);
        window.removeEventListener('pointercancel', stop);
      };
      const move = (moveEvent: PointerEvent) => {
        if (
          Math.abs(moveEvent.clientX - startX) < DRAG_THRESHOLD &&
          Math.abs(moveEvent.clientY - startY) < DRAG_THRESHOLD
        ) {
          return;
        }
        stop();
        startDrag('move', startEvent, 'header');
      };
      headerDragStop.current = stop;
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', stop);
      window.addEventListener('pointercancel', stop);
    };

    return (
      <section
        ref={ref}
        id={id}
        className={classes.join(' ')}
        aria-label={accessibleName}
        aria-labelledby={accessibleName ? undefined : titleId}
        data-phase={validInteraction?.phase}
        {...props}
      >
        {editing && (
          <>
            <span id={moveInstructionsId} className="visually-hidden">
              {labels?.moveInstructions}
            </span>
            <span id={resizeInstructionsId} className="visually-hidden">
              {labels?.resizeInstructions}
            </span>
          </>
        )}
        <header
          className="mds-board-tile-header"
          onPointerDown={onHeaderPointerDown}
        >
          {editing && (
            <DragHandle
              mode="move"
              label={labels?.move ?? ''}
              instructionsId={moveInstructionsId}
              controlsLabel={labels?.moveControls ?? ''}
              directionLabels={directionLabels}
              pressed={resolvedActive === 'move'}
              arrows={showDirections && resolvedActive === 'move'}
              {...handleEvents}
            />
          )}
          <h2 id={titleId} className="mds-board-tile-title">
            {title}
          </h2>
          {hidden && (
            <Badge
              className="mds-board-tile-badge"
              label={labels?.hidden ?? ''}
              variant="secondary"
              subtle
              pill
              startIcon={
                <i className="fa-solid fa-eye-slash" aria-hidden="true" />
              }
            />
          )}
          {editing && (onRemove || menuActions.length > 0) && (
            <div className="mds-board-tile-actions">
              {onRemove && (
                <RemoveButton label={labels?.remove ?? ''} onClick={onRemove} />
              )}
              {menuActions.length > 0 && (
                <Dropdown
                  className="mds-board-tile-menu"
                  placement="bottom-end"
                  trigger={
                    <ActionsTrigger
                      label={labels?.actions ?? ''}
                      startIcon={
                        <i
                          className="fa-solid fa-ellipsis-vertical"
                          aria-hidden="true"
                        />
                      }
                    />
                  }
                >
                  {menuActions.map((action) => {
                    const variant = allowedActionVariants.includes(
                      action.variant as 'default' | 'danger',
                    )
                      ? action.variant
                      : 'default';
                    const icon = isIconElement(action.icon)
                      ? action.icon
                      : undefined;
                    if (import.meta.env.DEV && action.icon != null && !icon) {
                      console.warn(
                        '[MDS BoardTile] action.icon must be an <i> or <svg> element.',
                      );
                    }
                    // Only `data-*` pass through. `attributes` is typed that way,
                    // but a plain-JS consumer could pass `onClick` or `role`.
                    const dataAttributes = Object.fromEntries(
                      Object.entries(action.attributes ?? {}).filter(([name]) =>
                        name.startsWith('data-'),
                      ),
                    );
                    if (
                      import.meta.env.DEV &&
                      Object.keys(action.attributes ?? {}).length !==
                        Object.keys(dataAttributes).length
                    ) {
                      console.warn(
                        '[MDS BoardTile] action.attributes accepts only data-* names. Others are ignored.',
                      );
                    }
                    const item = {
                      ...dataAttributes,
                      label: action.label,
                      variant,
                      startIcon: icon,
                      onClick: action.onClick,
                    };
                    return action.href ? (
                      <DropdownItemAction
                        key={action.id}
                        href={action.href}
                        {...item}
                      />
                    ) : (
                      <DropdownItemAction key={action.id} {...item} />
                    );
                  })}
                </Dropdown>
              )}
            </div>
          )}
        </header>
        <div className="mds-board-tile-content">{content}</div>
        {dropPlaying && (
          <DropOutline key={dropCount} onEnd={() => setDropPlaying(false)} />
        )}
        {editing && (
          <div className="mds-board-tile-resize">
            <DragHandle
              mode="resize"
              label={labels?.resize ?? ''}
              instructionsId={resizeInstructionsId}
              controlsLabel={labels?.resizeControls ?? ''}
              directionLabels={directionLabels}
              pressed={resolvedActive === 'resize'}
              arrows={showDirections && resolvedActive === 'resize'}
              {...handleEvents}
            />
          </div>
        )}
        <span className="visually-hidden" role="status">
          {statusMessage}
        </span>
      </section>
    );
  },
);
BoardTile.displayName = 'BoardTile';
