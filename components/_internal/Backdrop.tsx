import { FloatingOverlay } from '@floating-ui/react';
import type { ComponentProps } from 'react';
import { forwardRef } from 'react';

/**
 * Shared scrim that dims (and blurs) the page behind a layered surface such
 * as Modal, so future overlays (drawer, for example) look the same.
 *
 * It wraps Floating UI's `FloatingOverlay`, which fixes the element over the
 * viewport and can lock page scroll. The dim and blur come from `backdrop.css`;
 * the host adds its own layout (centring, z-index) through `className`.
 * Internal: not exported from the package.
 */
export const Backdrop = forwardRef<
  HTMLDivElement,
  ComponentProps<typeof FloatingOverlay>
>(function Backdrop({ className, ...props }, ref) {
  const classes = ['mds-backdrop'];
  if (className) {
    classes.push(className);
  }
  return <FloatingOverlay ref={ref} className={classes.join(' ')} {...props} />;
});
Backdrop.displayName = 'Backdrop';
