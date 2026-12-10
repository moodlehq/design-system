import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import { useEffect, useRef } from 'react';
import { Button } from '../button/index.js';
import { Tooltip } from '../tooltip/index.js';

/**
 * A handle for picking up a surface to move or resize it, with the direction
 * buttons that show after a click or keyboard pickup. Figma `Board handle`,
 * Type Move or Resize.
 *
 * The name is not tied to BoardTile so another draggable surface can reuse it.
 * It is presentational: it reports picked up, dropped, cancelled, direction and
 * drag events, and the host owns what those do. BoardTile is the only host today.
 * It lives here, like Scrim, and is not exported from the package. Promote it
 * to a public component only when a second host needs it. `drag-handle.css` is
 * bundled with each host's stylesheet through the host's import of this file.
 */
export type DragHandleMode = 'move' | 'resize';

// A press has to travel this far before it becomes a drag. Figma does not bind
// the threshold to a token; it matches the dashboard's click-vs-drag gap.
// Hosts use the same distance for a press on a surface header.
export const DRAG_THRESHOLD = 4;

/**
 * How an interaction happened, so the dashboard can tell a deliberate drop
 * from focus simply leaving the handle.
 * - `keyboard`: Enter, Space or an arrow key.
 * - `pointer`: a mouse, touch or pen press.
 * - `assistive`: a click from assistive technology, which has no pointer gesture.
 * - `blur`: focus left the picked-up handle. A drop, not a cancel, by design,
 *   so the behaviour is the same in every host.
 * - `button`: a direction button.
 */
export type DragHandleSource =
  'keyboard' | 'pointer' | 'assistive' | 'blur' | 'button';

export interface DragHandleDetail<
  S extends DragHandleSource = DragHandleSource,
> {
  source: S;
}

const DIRECTIONS = [
  { key: 'up', labelKey: 'up', icon: 'fa-arrow-up', x: 0, y: -1 },
  { key: 'down', labelKey: 'down', icon: 'fa-arrow-down', x: 0, y: 1 },
  { key: 'left', labelKey: 'left', icon: 'fa-arrow-left', x: -1, y: 0 },
  { key: 'right', labelKey: 'right', icon: 'fa-arrow-right', x: 1, y: 0 },
] as const;

const arrowDelta = (key: string): { x: number; y: number } | null => {
  switch (key) {
    case 'ArrowLeft':
      return { x: -1, y: 0 };
    case 'ArrowRight':
      return { x: 1, y: 0 };
    case 'ArrowUp':
      return { x: 0, y: -1 };
    case 'ArrowDown':
      return { x: 0, y: 1 };
    default:
      return null;
  }
};

const ResizeGrip = () => (
  <svg
    className="mds-drag-handle-grip"
    viewBox="0 0 12 12"
    aria-hidden="true"
    focusable="false"
  >
    {/* Geometry is the Figma custom grip (two diagonal strokes), not a token. */}
    <path
      d="M10.8 1.2L1.2 10.8M10.8 6L6 10.8"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export interface DragHandleProps {
  /** Move is the grip in the header. Resize is the corner grip. */
  mode: DragHandleMode;
  /** Accessible name of the handle button. Caller-supplied translated string. */
  label: string;
  /** Id of the visually hidden instructions element the handle is described by. */
  instructionsId: string;
  /** Accessible name of the group of direction buttons. */
  controlsLabel: string;
  /** Accessible names of the direction buttons. Screen sides, including in RTL. */
  directionLabels: {
    up: string;
    down: string;
    left: string;
    right: string;
  };
  /** The handle is picked up. Gives it the pressed look and `aria-pressed`. */
  pressed: boolean;
  /** Shows the direction buttons. Set only for a click or keyboard pickup. */
  arrows: boolean;
  /** Picked up without a drag: Enter, Space, an assistive click, or a short press. */
  onActivate?: (
    mode: DragHandleMode,
    detail: DragHandleDetail<'keyboard' | 'pointer' | 'assistive'>,
  ) => void;
  /** Dropped: Enter, Space, a second press, or focus leaving the handle. */
  onCommit?: (
    mode: DragHandleMode,
    detail: DragHandleDetail<'keyboard' | 'pointer' | 'blur'>,
  ) => void;
  /** Escape cancelled the pickup. */
  onCancel?: (mode: DragHandleMode) => void;
  /** Arrow key or direction button. -1 is screen left or up, 1 is screen right or down. */
  onDirection?: (
    mode: DragHandleMode,
    horizontal: number,
    vertical: number,
    detail: DragHandleDetail<'keyboard' | 'button'>,
  ) => void;
  /** A press moved at least the drag threshold, so it is a drag. */
  onHandlePointerDown?: (mode: DragHandleMode, event: PointerEvent) => void;
}

export const DragHandle = ({
  mode,
  label,
  instructionsId,
  controlsLabel,
  directionLabels,
  pressed,
  arrows,
  onActivate,
  onCommit,
  onCancel,
  onDirection,
  onHandlePointerDown,
}: DragHandleProps) => {
  const gestureStop = useRef<(() => void) | null>(null);
  useEffect(() => () => gestureStop.current?.(), []);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      target.classList.contains('mds-drag-handle-control')
    ) {
      // Keyboard use clears a pointer-press mark so the focus ring returns.
      delete target.dataset.pointerFocus;
    }

    const fromHandle =
      target instanceof HTMLElement &&
      target.classList.contains('mds-drag-handle-control');
    const delta = arrowDelta(event.key);

    if ((event.key === 'Enter' || event.key === ' ') && fromHandle) {
      event.preventDefault();
      if (pressed) onCommit?.(mode, { source: 'keyboard' });
      else onActivate?.(mode, { source: 'keyboard' });
      return;
    }

    if (!pressed) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onCancel?.(mode);
      return;
    }

    if (delta) {
      event.preventDefault();
      onDirection?.(mode, delta.x, delta.y, { source: 'keyboard' });
    }
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    if (pressed) {
      event.preventDefault();
      // The drop completes on the up-event, not the down-event, so a press that
      // is released elsewhere or cancelled drops nothing (WCAG 2.5.2).
      gestureStop.current?.();
      const stop = () => {
        gestureStop.current = null;
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', stop);
      };
      const up = () => {
        stop();
        onCommit?.(mode, { source: 'pointer' });
      };
      gestureStop.current = stop;
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', stop);
      return;
    }
    // A pointer press focuses the handle so blur can drop it, without the
    // keyboard focus ring. Some browsers still match :focus-visible after a
    // scripted focus, so the press is marked and the ring is suppressed in CSS.
    event.currentTarget.dataset.pointerFocus = 'true';
    event.currentTarget.focus({ focusVisible: false });

    const startX = event.clientX;
    const startY = event.clientY;
    const startEvent = event.nativeEvent;
    let dragged = false;
    const stop = () => {
      gestureStop.current = null;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
    };
    const move = (moveEvent: PointerEvent) => {
      if (
        Math.abs(moveEvent.clientX - startX) < DRAG_THRESHOLD &&
        Math.abs(moveEvent.clientY - startY) < DRAG_THRESHOLD
      ) {
        return;
      }
      if (dragged) return;
      dragged = true;
      // A drag keeps the press coordinates. Arrows stay hidden because this
      // is not a click pickup.
      onHandlePointerDown?.(mode, startEvent);
    };
    const up = () => {
      stop();
      if (!dragged) onActivate?.(mode, { source: 'pointer' });
    };
    const cancel = () => stop();
    gestureStop.current?.();
    gestureStop.current = stop;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
  };

  return (
    <div
      className={`mds-drag-handle mds-drag-handle--${mode}${pressed ? ' mds-drag-handle--pressed' : ''}`}
      onKeyDown={(event) => {
        // The handle's own keydown runs on the button, inside the tooltip,
        // so Escape is handled before the tooltip dismisses it.
        const target = event.target;
        if (
          target instanceof HTMLElement &&
          target.classList.contains('mds-drag-handle-control')
        ) {
          return;
        }
        onKeyDown(event);
      }}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (
          pressed &&
          (!(next instanceof Node) || !event.currentTarget.contains(next))
        ) {
          onCommit?.(mode, { source: 'blur' });
        }
      }}
    >
      {/* A held handle's tooltip would cover the up arrow and, while open, claims
            Escape before the handle can cancel the pickup. */}
      <Tooltip label={label} disabled={pressed}>
        <button
          type="button"
          className="mds-drag-handle-control"
          aria-label={label}
          aria-describedby={instructionsId}
          aria-pressed={pressed}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onBlur={(event) => {
            // The pointer-press mark lasts only for that focus, so a later
            // keyboard visit still shows the focus ring.
            delete event.currentTarget.dataset.pointerFocus;
          }}
          onClick={(event) => {
            // A real pointer click is decided on pointerup, so a drag is not
            // also a pickup. A zero-detail click is assistive technology,
            // which does not produce a pointer gesture.
            if (event.detail !== 0 || pressed) return;
            onActivate?.(mode, { source: 'assistive' });
          }}
        >
          {mode === 'move' ? (
            <i className="fa-solid fa-grip-vertical" aria-hidden="true" />
          ) : (
            <ResizeGrip />
          )}
        </button>
      </Tooltip>
      {arrows && (
        <div
          className="mds-drag-handle-directions"
          role="group"
          aria-label={controlsLabel}
        >
          {DIRECTIONS.map((direction) => (
            <Button
              key={direction.key}
              type="button"
              variant="secondary"
              size="lg"
              className={`mds-drag-handle-direction mds-drag-handle-direction--${direction.key}`}
              aria-label={directionLabels[direction.labelKey]}
              tabIndex={-1}
              onPointerDown={(event: ReactPointerEvent<HTMLButtonElement>) => {
                // Keep focus on the handle. A direction button taking focus
                // would look like the handle had been left.
                event.preventDefault();
                event.stopPropagation();
              }}
              startIcon={
                <i
                  className={`fa-solid ${direction.icon}`}
                  aria-hidden="true"
                />
              }
              onClick={() =>
                onDirection?.(mode, direction.x, direction.y, {
                  source: 'button',
                })
              }
            />
          ))}
        </div>
      )}
    </div>
  );
};
