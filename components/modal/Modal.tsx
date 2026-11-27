import {
  FloatingFocusManager,
  FloatingPortal,
  useDismiss,
  useFloating,
  useInteractions,
  useMergeRefs,
  useRole,
} from '@floating-ui/react';
import type { HTMLAttributes, ReactNode, Ref, RefObject } from 'react';
import { forwardRef, useEffect, useId, useLayoutEffect, useState } from 'react';
import { Scrim } from '../_internal/Scrim.js';
import type { ButtonProps } from '../button/index.js';
import { Button } from '../button/index.js';
import type { CheckboxProps } from '../checkbox/index.js';
import { Checkbox } from '../checkbox/index.js';
import { CloseButton } from '../close-button/index.js';
import type { LinkProps } from '../link/index.js';
import { Link } from '../link/index.js';

/** ARIA role of the modal: `dialog`, or `alertdialog` when it needs an immediate answer. */
export type ModalRole = 'dialog' | 'alertdialog';

/** Action button in the modal footer. The label is required and has no default. */
export interface ModalAction extends Omit<
  ButtonProps,
  'label' | 'variant' | 'size' | 'startIcon' | 'endIcon'
> {
  /** Visible button text. Use a specific verb that matches the title. */
  label: string;
  /**
   * Ref to the button. Pass the same ref as `initialFocusRef` to focus the least
   * destructive action when a confirmation opens.
   */
  ref?: Ref<HTMLButtonElement>;
}

/**
 * The secondary action. `onClick` is required: the Modal never closes itself,
 * so the consumer decides what the action does (usually calling the same
 * handler as `onClose`).
 */
export interface ModalSecondaryAction extends ModalAction {
  /** Called when the action is clicked. Close the modal here if the action is a way back. */
  onClick: NonNullable<ButtonProps['onClick']>;
}

/** The primary action. Use `danger` only when the action is destructive and hard to undo. */
export interface ModalPrimaryAction extends ModalAction {
  /** Visual style of the primary action: `primary` or `danger`. Defaults to `primary`. */
  variant?: 'primary' | 'danger';
}

/**
 * The one optional footer element: plain `supporting-text`, a low-prominence
 * `button`, a `link` or a `checkbox`. Pick it with `kind`. It is not a slot.
 */
export type ModalFooterContent =
  | {
      /** Short note or status about the task. Plain text only. */
      kind: 'supporting-text';
      /** Pre-translated text shown in the footer. */
      text: string;
    }
  | ({ kind: 'button' } & ModalAction)
  | ({ kind: 'link' } & Omit<LinkProps, 'variant'>)
  | ({ kind: 'checkbox' } & CheckboxProps);

interface ModalBaseProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'role' | 'aria-describedby'
> {
  /** Whether the modal is open. The modal is controlled: update it from `onClose`. */
  open: boolean;
  /** Called when people close the modal with the Close button, Esc or an outside click. */
  onClose: () => void;
  /** Pre-translated title. Rendered as an `h2` and used as the modal's accessible name. */
  title: string;
  /** Pre-translated accessible name for the Close button. */
  closeAriaLabel: string;
  /** Content slot for the body. Start any headings at level 3. */
  children?: ReactNode;
  /** The action that completes the task the title names. Always shown. */
  primaryAction: ModalPrimaryAction;
  /**
   * The other answer to the title's question. Leave out when there is no other
   * answer. It never closes the modal on its own: `onClick` is required, so
   * call `onClose` (or your own close handler) from it when it is a way back.
   */
  secondaryAction?: ModalSecondaryAction;
  /** One optional footer element, shown beside the actions (above them on small screens). */
  footerContent?: ModalFooterContent;
  /** Element to focus on open instead of the first interactive control, such as the least destructive action. */
  initialFocusRef?: RefObject<HTMLElement | null>;
}

/**
 * A plain dialog. `aria-describedby` is optional here.
 */
interface ModalDialogProps {
  /** ARIA role. Defaults to `dialog`. Use `alertdialog` for a confirmation that needs an immediate answer. */
  role?: 'dialog';
  /** Id of the element that describes the modal. Optional for a `dialog`. */
  'aria-describedby'?: string;
}

/**
 * A confirmation that needs an immediate answer. The message must be linked to
 * the modal so a screen reader reads it with the title, so `aria-describedby`
 * is required. An outside click never closes it.
 */
interface ModalAlertDialogProps {
  /** Use `alertdialog` for a confirmation that needs an immediate answer. */
  role: 'alertdialog';
  /** Id of the confirmation's message, rendered in the body. Required so the message is read with the title. */
  'aria-describedby': string;
}

/** Props for Modal. `aria-describedby` is required when `role` is `alertdialog`. */
export type ModalProps = ModalBaseProps &
  (ModalDialogProps | ModalAlertDialogProps);

const allowedRoles: ModalRole[] = ['dialog', 'alertdialog'];
const allowedPrimaryVariants: NonNullable<ModalPrimaryAction['variant']>[] = [
  'primary',
  'danger',
];

// Outside clicks are ignored while the body holds input so a stray click never
// discards what people have typed. Hidden inputs hold no user input. A footer
// checkbox counts as input too (see `outsidePress` below).
const INPUT_SELECTOR =
  'input:not([type="hidden"]), select, textarea, [contenteditable]:not([contenteditable="false"])';

// Drops the `kind` discriminator so the rest can be spread onto the component.
// The cast is safe: `kind` is the only key removed, and Omit<T, 'kind'> is
// exactly the remaining shape.
const withoutKind = <T extends { kind: string }>(value: T): Omit<T, 'kind'> => {
  const rest: Partial<T> = { ...value };
  delete rest.kind;
  return rest as Omit<T, 'kind'>;
};

const renderFooterContent = (footerContent: ModalFooterContent) => {
  switch (footerContent.kind) {
    case 'supporting-text':
      return <p className="mds-modal__supporting-text">{footerContent.text}</p>;
    case 'button': {
      const buttonProps = withoutKind(footerContent);
      // Fixed variant and size come last so untyped callers can't override them.
      return <Button {...buttonProps} variant="ghost" size="lg" />;
    }
    case 'link': {
      const linkProps = withoutKind(footerContent);
      return <Link variant="primary" {...linkProps} />;
    }
    case 'checkbox': {
      const checkboxProps = withoutKind(footerContent);
      return <Checkbox {...checkboxProps} />;
    }
    default:
      return null;
  }
};

/** Dialog that sits on top of the page for one short, focused task and asks people to respond before they carry on. Not for passive feedback (toast), short help (popover), a task that needs the page usable (drawer) or multi-step work (full page). Render Modal outside table and list markup (`<table>`, `<tbody>`, `<ul>`, `<ol>`): it renders a hidden `<span>` where it is declared, which is invalid there. */
export const Modal = forwardRef<HTMLDivElement, ModalProps>(function Modal(
  {
    open,
    onClose,
    title,
    closeAriaLabel,
    children,
    primaryAction,
    secondaryAction,
    footerContent,
    role,
    initialFocusRef,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  // State, not a ref: FloatingPortal mounts its children one render after `open`
  // turns true, so effects that depend on the body must re-run when it appears.
  const [bodyEl, setBodyEl] = useState<HTMLDivElement | null>(null);
  // Inner wrapper around `children`. Once the body reaches its max height its own
  // box stops changing, so growing content is only visible through this element.
  const [contentEl, setContentEl] = useState<HTMLDivElement | null>(null);
  const [isBodyScrollable, setIsBodyScrollable] = useState(false);
  // FloatingPortal mounts under document.body, so the modal does not inherit
  // direction from a local `dir` wrapper (only from the document). A hidden
  // anchor rendered in place gives us the direction the caller is in, and it is
  // mirrored onto the portaled overlay, as Dropdown does for its menu. The
  // anchor is a `<span>`, so render Modal outside `<table>`, `<tbody>` and
  // `<ul>`/`<ol>` parents, where a span child is invalid DOM nesting.
  const [anchorEl, setAnchorEl] = useState<HTMLSpanElement | null>(null);
  const [direction, setDirection] = useState<'ltr' | 'rtl'>('ltr');

  useEffect(() => {
    if (import.meta.env.DEV && role && !allowedRoles.includes(role)) {
      console.warn(
        `[MDS Modal] Invalid role "${role}". Falling back to "dialog". Allowed: ${allowedRoles.join(', ')}`,
      );
    }
  }, [role]);

  const describedBy = props['aria-describedby'];
  useEffect(() => {
    // The type already requires it, but JS callers and casts can skip it.
    if (import.meta.env.DEV && role === 'alertdialog' && !describedBy) {
      console.warn(
        '[MDS Modal] An alertdialog needs `aria-describedby` pointing at its message, so a screen reader reads the message with the title.',
      );
    }
  }, [role, describedBy]);

  useEffect(() => {
    if (
      import.meta.env.DEV &&
      primaryAction.variant &&
      !allowedPrimaryVariants.includes(primaryAction.variant)
    ) {
      console.warn(
        `[MDS Modal] Invalid primaryAction.variant "${primaryAction.variant}". Falling back to "primary". Allowed: ${allowedPrimaryVariants.join(', ')}`,
      );
    }
  }, [primaryAction.variant]);

  const resolvedRole: ModalRole =
    role && allowedRoles.includes(role) ? role : 'dialog';

  // A scrolling region with no focusable content can't be scrolled with the
  // keyboard (WCAG 2.1.1), so the body only becomes a tab stop while it overflows.
  useLayoutEffect(() => {
    if (!bodyEl) {
      return undefined;
    }
    const measure = () =>
      setIsBodyScrollable(bodyEl.scrollHeight > bodyEl.clientHeight);
    // Measure once now: the observer's first callback arrives a frame later,
    // which leaves a scrollable body unreachable by keyboard until then.
    measure();
    if (typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(bodyEl);
    if (contentEl) {
      observer.observe(contentEl);
    }
    return () => observer.disconnect();
  }, [bodyEl, contentEl]);

  useLayoutEffect(() => {
    if (anchorEl) {
      setDirection(
        getComputedStyle(anchorEl).direction === 'rtl' ? 'rtl' : 'ltr',
      );
    }
  }, [anchorEl]);

  const { refs, context } = useFloating({
    open,
    onOpenChange: (nextOpen) => {
      if (!nextOpen) {
        onClose();
      }
    },
  });

  const dismiss = useDismiss(context, {
    // Esc always closes. An outside click only closes a modal that has no input
    // and isn't a confirmation: a stray click must never discard what someone
    // entered or chose (body input, footer checkbox), or answer a confirmation
    // that needs an explicit choice. Cancel, Close and Esc still leave.
    outsidePress: () =>
      resolvedRole !== 'alertdialog' &&
      footerContent?.kind !== 'checkbox' &&
      (!bodyEl || !bodyEl.querySelector(INPUT_SELECTOR)),
  });
  const floatingRole = useRole(context, { role: resolvedRole });
  const { getFloatingProps } = useInteractions([dismiss, floatingRole]);

  const mergedRef = useMergeRefs([refs.setFloating, ref]);

  if (!open) {
    return null;
  }

  // Deliberately no Bootstrap `modal-header`, `modal-body` or `modal-footer`
  // classes, unlike most MDS components. They are not behaviour-free: they set
  // flex-wrap, padding and borders from `--bs-modal-*` variables that only exist
  // under Bootstrap's `.modal`, give `.btn-close` negative margins and add a
  // margin to every footer child, so each would need resetting. Moodle theme
  // overrides and Behat selectors for those classes would also restyle the new
  // layout. `.modal` itself is left out because Bootstrap hides it.
  const classes = ['mds-modal'];
  if (className) {
    classes.push(className);
  }

  // The prop is typed as a narrow union but JS callers can pass anything, so the
  // value is checked at runtime and falls back to the safe default.
  const { variant: requestedVariant, ...primaryProps } = primaryAction;
  const primaryVariant =
    requestedVariant && allowedPrimaryVariants.includes(requestedVariant)
      ? requestedVariant
      : 'primary';

  return (
    <>
      <span ref={setAnchorEl} hidden aria-hidden="true" />
      <FloatingPortal>
        <Scrim lockScroll className="mds-modal__overlay" dir={direction}>
          {/* A div with Floating UI rather than native <dialog>: decided, to match the
              repo's overlay pattern. modal + outsideElementsInert make the page behind
              inert, not just aria-hidden. */}
          <FloatingFocusManager
            context={context}
            modal
            outsideElementsInert
            initialFocus={initialFocusRef ?? 0}
            returnFocus
          >
            <div
              ref={mergedRef}
              className={classes.join(' ')}
              aria-labelledby={titleId}
              {...getFloatingProps(props)}
              // After the spread so a consumer can't turn it off: aria-modal={false}
              // would break the inert and focus trap contract this component makes.
              aria-modal="true"
            >
              <div className="mds-modal__header">
                <h2 id={titleId} className="mds-modal__title">
                  {title}
                </h2>
                <CloseButton
                  className="mds-modal__close"
                  aria-label={closeAriaLabel}
                  onClick={onClose}
                />
              </div>
              <div
                ref={setBodyEl}
                className="mds-modal__body"
                tabIndex={isBodyScrollable ? 0 : undefined}
              >
                <div ref={setContentEl}>{children}</div>
              </div>
              <div className="mds-modal__footer">
                {footerContent && (
                  <div className="mds-modal__footer-content">
                    {renderFooterContent(footerContent)}
                  </div>
                )}
                <div className="mds-modal__actions">
                  {secondaryAction && (
                    // Consumer props first so untyped callers can't override the
                    // fixed variant and size that keep the button hierarchy.
                    <Button
                      {...secondaryAction}
                      variant="outline-secondary"
                      size="lg"
                    />
                  )}
                  <Button
                    {...primaryProps}
                    variant={primaryVariant}
                    size="lg"
                  />
                </div>
              </div>
            </div>
          </FloatingFocusManager>
        </Scrim>
      </FloatingPortal>
    </>
  );
});
Modal.displayName = 'Modal';
