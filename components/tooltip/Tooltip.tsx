import {
  FloatingArrow,
  FloatingPortal,
  arrow,
  autoUpdate,
  flip,
  limitShift,
  offset,
  shift,
  useClick,
  useDismiss,
  useFloating,
  useFocus,
  useHover,
  useInteractions,
  useMergeRefs,
  useRole,
} from '@floating-ui/react';
import type { HTMLAttributes, ReactElement, Ref } from 'react';
import { cloneElement, isValidElement, useEffect, useState } from 'react';

type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';
type TooltipVariant = 'dark' | 'light';

/** Props for Tooltip. */
export interface TooltipProps extends HTMLAttributes<HTMLDivElement> {
  /** Tooltip text displayed in the popup. Must be a caller-supplied translated string. */
  label: string;
  /** Preferred physical side of the trigger the tooltip appears on. Defaults to `top`. Auto-flips to avoid viewport edges. In RTL, `left` and `right` still mean viewport-left and viewport-right. */
  placement?: TooltipPlacement;
  /** Colour mode. `dark` uses a dark background with light text; `light` uses a light background with dark text. Defaults to `dark`. */
  variant?: TooltipVariant;
  /** Keeps the tooltip closed while true, for example while the trigger is held for a drag. It also stops the tooltip claiming Escape. Defaults to `false`. */
  disabled?: boolean;
  /** The trigger element. Must be a single React element that forwards refs. */
  children: ReactElement;
}

const allowedPlacements: TooltipPlacement[] = [
  'top',
  'bottom',
  'left',
  'right',
];
const allowedVariants: TooltipVariant[] = ['dark', 'light'];

const hasTextChildren = (value: unknown): boolean => {
  if (typeof value === 'string') {
    return value.trim().length > 0;
  }

  if (typeof value === 'number') {
    return true;
  }

  if (Array.isArray(value)) {
    return value.some(hasTextChildren);
  }

  return false;
};

const ARROW_HEIGHT = 6;
const ARROW_WIDTH = 12;
const ARROW_GAP = 8;

/** Short, non-interactive text popup shown on hover or focus of its single child element. Do not put essential information or interactive content in it; use Alert for persistent messages. */
export const Tooltip = ({
  label,
  placement = 'top',
  variant = 'dark',
  disabled = false,
  children,
  className,
  ...props
}: TooltipProps) => {
  // Internal story/test hook: extract from rest props so it is not forwarded to the wrapper.
  const { 'data-forced-open': dataForcedOpen, ...wrapperProps } =
    props as TooltipProps & { 'data-forced-open'?: string };
  const [isOpen, setIsOpen] = useState(false);
  const isForcedOpen = dataForcedOpen !== undefined;
  // `disabled` wins over a forced-open story so a held trigger never shows it.
  const isTooltipOpen = !disabled && (isForcedOpen || isOpen);
  // useState (not useRef) is intentional: updating the state triggers a re-render
  // so Floating UI re-measures the arrow element after it mounts.
  const [arrowEl, setArrowEl] = useState<SVGSVGElement | null>(null);

  // Runtime fallback — warn in dev and use defaults for invalid values.
  // useEffect keeps warnings from repeating on internal open/close state renders.
  useEffect(() => {
    if (
      import.meta.env.DEV &&
      !allowedPlacements.includes(placement as TooltipPlacement)
    ) {
      console.warn(
        `[MDS Tooltip] Invalid placement "${placement}". Falling back to "top". Allowed: ${allowedPlacements.join(', ')}`,
      );
    }

    if (
      import.meta.env.DEV &&
      !allowedVariants.includes(variant as TooltipVariant)
    ) {
      console.warn(
        `[MDS Tooltip] Invalid variant "${variant}". Falling back to "dark". Allowed: ${allowedVariants.join(', ')}`,
      );
    }
  }, [placement, variant]);

  const resolvedPlacement = allowedPlacements.includes(
    placement as TooltipPlacement,
  )
    ? placement
    : 'top';
  const resolvedVariant = allowedVariants.includes(variant as TooltipVariant)
    ? variant
    : 'dark';

  const { refs, floatingStyles, context, isPositioned, update } = useFloating({
    open: isTooltipOpen,
    onOpenChange: (nextOpen) => {
      if (!isForcedOpen) {
        setIsOpen(nextOpen);
      }
    },
    placement: resolvedPlacement,
    middleware: [
      offset(ARROW_HEIGHT + ARROW_GAP),
      flip(),
      shift({ padding: 8, limiter: limitShift() }),
      arrow({ element: arrowEl, padding: 4 }),
    ],
    // The isTooltipOpen guard ensures autoUpdate does not unnecessarily attach scroll and
    // resize listeners to every tooltip on the page — even closed ones. FloatingPortal
    // keeps the bubble in the DOM at all times, so both elements are always mounted.
    whileElementsMounted: isTooltipOpen ? autoUpdate : undefined,
  });

  const { setReference, setFloating } = refs;

  // Force an immediate position recalculation when the tooltip opens.
  // autoUpdate handles continuous updates while mounted, but does not
  // guarantee a fresh measurement on the exact frame the tooltip becomes visible.
  useEffect(() => {
    if (isTooltipOpen) {
      update();
    }
  }, [isTooltipOpen, update]);

  const hover = useHover(context, {
    move: false,
    delay: { open: 200, close: 0 },
  });
  const focus = useFocus(context);
  // useClick enables tap-to-toggle on touch devices where hover never fires.
  // ignoreMouse prevents double-firing on pointer devices that also emit click.
  const click = useClick(context, { ignoreMouse: true });
  // Esc is handled below so it only dismisses the tooltip (see the effect).
  const dismiss = useDismiss(context, {
    outsidePress: true,
    escapeKey: false,
  });

  // A tooltip is the topmost layer, so Esc must dismiss it and nothing beneath
  // it (WCAG 1.4.13). Floating UI's useDismiss listens on document in the bubble
  // phase, and so does a Modal underneath, so both would react to one press.
  // A capture listener on document runs first: it closes the tooltip and stops
  // the event before any bubble-phase listener (such as the Modal's) sees it.
  useEffect(() => {
    if (!isTooltipOpen || isForcedOpen) {
      return undefined;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setIsOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [isTooltipOpen, isForcedOpen]);
  const role = useRole(context, { role: 'tooltip' });

  const { getReferenceProps, getFloatingProps } = useInteractions([
    hover,
    focus,
    click,
    dismiss,
    role,
  ]);

  const wrapperClassName = [
    'mds-tooltip',
    `mds-tooltip--${resolvedVariant}`,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const triggerElement = isValidElement(children)
    ? (children as ReactElement<{
        'aria-describedby'?: string;
        'aria-label'?: string;
        'aria-labelledby'?: string;
        label?: string;
        ref?: Ref<HTMLElement>;
        [key: string]: unknown;
      }>)
    : null;
  const childRef = triggerElement?.props.ref;
  const mergedTriggerRef = useMergeRefs([setReference, childRef]);

  if (!triggerElement) {
    if (import.meta.env.DEV) {
      console.error(
        '[MDS Tooltip] children must be a single React element that forwards refs.',
      );
    }

    return <div className={wrapperClassName} {...props} />;
  }

  const existingDescribedBy = triggerElement.props['aria-describedby'] ?? '';
  const existingAriaLabel = triggerElement.props['aria-label'];
  // When the trigger is already named by the same text as the tooltip, adding
  // the tooltip as its description makes screen readers say it twice.
  const repeatsAccessibleName =
    existingAriaLabel !== undefined &&
    existingAriaLabel.trim() === label.trim();
  const describedByIds = new Set([
    ...existingDescribedBy.split(/\s+/).filter(Boolean),
    ...(repeatsAccessibleName ? [] : [context.floatingId]),
  ]);
  const hasLikelyAccessibleName =
    Boolean(existingAriaLabel) ||
    Boolean(triggerElement.props['aria-labelledby']) ||
    Boolean(triggerElement.props.label?.trim()) ||
    hasTextChildren(triggerElement.props.children);
  const resolvedAriaStrategy = hasLikelyAccessibleName
    ? 'description'
    : 'label';

  const trigger = cloneElement(triggerElement, {
    ...getReferenceProps(triggerElement.props),
    ...(resolvedAriaStrategy === 'description'
      ? {
          'aria-describedby': Array.from(describedByIds).join(' ') || undefined,
        }
      : {
          // In label mode, the tooltip text becomes the trigger's accessible name.
          // Preserve a caller-supplied aria-label when present.
          'aria-label': existingAriaLabel ?? label,
        }),
    ref: mergedTriggerRef,
  });

  return (
    <div
      // mds-tooltip--{variant} on the wrapper is intentionally kept for
      // consumer-side targeting (e.g. styling the trigger area per variant).
      // Variant-specific bubble styles live on mds-tooltip__bubble--{variant}.
      className={wrapperClassName}
      {...wrapperProps}
    >
      {trigger}
      <FloatingPortal>
        <div
          ref={setFloating}
          style={floatingStyles}
          className={[
            'mds-tooltip__bubble',
            `mds-tooltip__bubble--${resolvedVariant}`,
          ].join(' ')}
          id={context.floatingId}
          // data-open has no CSS effect — it is used only in tests to assert open state.
          data-open={isTooltipOpen ? '' : undefined}
          data-positioned={isTooltipOpen && isPositioned ? '' : undefined}
          data-forced-open={dataForcedOpen}
          {...getFloatingProps()}
        >
          <div className="mds-tooltip__content">
            <span className="mds-tooltip__text">{label}</span>
          </div>
          <FloatingArrow
            ref={setArrowEl}
            context={context}
            width={ARROW_WIDTH}
            height={ARROW_HEIGHT}
            className="mds-tooltip__arrow"
          />
        </div>
      </FloatingPortal>
    </div>
  );
};
