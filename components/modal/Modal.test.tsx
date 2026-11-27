import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Combobox } from '../combobox/index.js';
import { Dropdown, DropdownItemAction } from '../dropdown/index.js';
import { Tooltip } from '../tooltip/index.js';
import type { ModalProps } from './Modal.js';
import { Modal } from './Modal.js';

const baseProps: ModalProps = {
  open: true,
  onClose: () => {},
  title: 'Publish quiz?',
  closeAriaLabel: 'Close',
  primaryAction: { label: 'Publish' },
};

const renderModal = (props: Partial<ModalProps> = {}) =>
  render(<Modal {...baseProps} {...props} />);

describe('Modal: Unit Test', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders nothing while closed', () => {
    renderModal({ open: false });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders a modal dialog with the mds-modal class', () => {
    renderModal();
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveClass('mds-modal');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
  });

  it('keeps aria-modal true when a consumer passes aria-modal', () => {
    // The spread would otherwise let aria-modal={false} turn off the inert and
    // trap contract.
    renderModal({ 'aria-modal': false });
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
  });

  it('labels the dialog with the title rendered as an h2', () => {
    renderModal();
    const heading = screen.getByRole('heading', {
      level: 2,
      name: 'Publish quiz?',
    });
    expect(screen.getByRole('dialog')).toHaveAttribute(
      'aria-labelledby',
      heading.id,
    );
    expect(screen.getByRole('dialog', { name: 'Publish quiz?' })).toBeVisible();
  });

  it('uses the alertdialog role when requested', () => {
    renderModal({ role: 'alertdialog', 'aria-describedby': 'message' });
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });

  it('warns in development when an alertdialog has no aria-describedby', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    // JS callers can skip what the type requires, so the cast is safe here.
    renderModal({ role: 'alertdialog' } as unknown as Partial<ModalProps>);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('alertdialog needs `aria-describedby`'),
    );
  });

  it('falls back to dialog for an invalid role and warns in development', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    renderModal({ role: 'tooltip' as unknown as ModalProps['role'] });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('[MDS Modal] Invalid role "tooltip"'),
    );
  });

  it('merges className and forwards extra props to the dialog', () => {
    renderModal({
      className: 'custom',
      'data-testid': 'modal',
      'aria-describedby': 'message',
    } as Partial<ModalProps>);
    const dialog = screen.getByTestId('modal');
    expect(dialog).toHaveClass('mds-modal', 'custom');
    expect(dialog).toHaveAttribute('aria-describedby', 'message');
  });

  it('forwards the ref to the dialog element', () => {
    const ref = createRef<HTMLDivElement>();
    render(<Modal {...baseProps} ref={ref} />);
    expect(ref.current).toBe(screen.getByRole('dialog'));
  });

  it('renders the body content', () => {
    renderModal({ children: <p>Body content</p> });
    expect(screen.getByText('Body content')).toBeInTheDocument();
  });

  it('names the Close button from closeAriaLabel and closes on click', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderModal({ onClose, closeAriaLabel: 'Close dialog' });
    await user.click(screen.getByRole('button', { name: 'Close dialog' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes on Esc', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderModal({ onClose });
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes on an outside click when the body has no input', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderModal({ onClose, children: <p>Message</p> });
    await user.click(document.body);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('ignores an outside click when the body contains input', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderModal({
      onClose,
      children: <input aria-label="Section name" />,
    });
    await user.click(document.body);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('ignores an outside click when the footer holds a checkbox', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderModal({
      onClose,
      footerContent: { kind: 'checkbox', label: 'Notify students by email' },
    });
    await user.click(document.body);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('ignores an outside click on an alertdialog, but Esc still closes it', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderModal({
      onClose,
      role: 'alertdialog',
      'aria-describedby': 'message',
      children: <p id="message">This can’t be undone.</p>,
    });
    await user.click(document.body);
    expect(onClose).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('still closes on Esc when the body contains input', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderModal({ onClose, children: <input aria-label="Section name" /> });
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  describe('primary action variant', () => {
    it('falls back to primary for an invalid variant and warns in development', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      renderModal({
        // A JS caller can pass any string, so cast past the narrow union.
        primaryAction: {
          label: 'Publish',
          variant: 'ghost' as unknown as 'primary',
        },
      });
      expect(screen.getByRole('button', { name: 'Publish' })).toHaveClass(
        'btn-primary',
      );
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('Invalid primaryAction.variant "ghost"'),
      );
    });

    it('keeps danger', () => {
      renderModal({ primaryAction: { label: 'Delete', variant: 'danger' } });
      expect(screen.getByRole('button', { name: 'Delete' })).toHaveClass(
        'btn-danger',
      );
    });

    it('does not let untyped props override the secondary button variant', () => {
      renderModal({
        secondaryAction: {
          label: 'Cancel',
          onClick: () => {},
          ...({ variant: 'danger' } as object),
        },
      });
      expect(screen.getByRole('button', { name: 'Cancel' })).toHaveClass(
        'btn-outline-secondary',
      );
    });
  });

  describe('body scroll observer', () => {
    it('observes the content wrapper as well as the body', async () => {
      const observed: Element[] = [];
      vi.stubGlobal(
        'ResizeObserver',
        class {
          observe = (element: Element) => observed.push(element);
          disconnect = () => {};
          unobserve = () => {};
        },
      );
      try {
        renderModal({ children: <p>Content</p> });
        const content = (await screen.findByText('Content')).parentElement;
        await waitFor(() => expect(observed).toContain(content));
        // The body's own box stops changing at max height, so the inner
        // wrapper is what reveals content that grows later.
        expect(observed).toContain(content?.parentElement);
      } finally {
        vi.unstubAllGlobals();
      }
    });
  });

  describe('nested layers', () => {
    it('closes an open Tooltip on Esc without closing the modal', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      renderModal({
        onClose,
        children: (
          <Tooltip label="More detail">
            <button type="button">Trigger</button>
          </Tooltip>
        ),
      });

      // The bubble stays mounted and CSS toggles it from `data-open`, which jsdom
      // can't paint, so the attribute is what shows whether it is open.
      const tooltip = screen.getByRole('tooltip', { hidden: true });
      // Hover, not click: focus stays on the Close button, so the key press never
      // passes through the tooltip's own handlers and only the document-level
      // Esc listeners see it. That is the case that closed the modal too.
      await user.hover(screen.getByRole('button', { name: 'Trigger' }));
      await waitFor(() => expect(tooltip).toHaveAttribute('data-open'));

      await user.keyboard('{Escape}');
      await waitFor(() => expect(tooltip).not.toHaveAttribute('data-open'));
      expect(onClose).not.toHaveBeenCalled();

      await user.keyboard('{Escape}');
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('takes one Esc each to close a Combobox list, clear its text and close the modal', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      renderModal({
        onClose,
        children: (
          <Combobox
            label="Members"
            options={[{ value: 'jose', label: 'José Alvarez' }]}
            clearLabel="Clear all"
            showOptionsLabel="Show options"
            removeLabel={(name: string) => `Remove ${name}`}
            loadingLabel="Loading results…"
            noResultsLabel={(query: string) => `No matches for '${query}'`}
            resultsAnnouncement={(count: number) =>
              `${count} results available`
            }
          />
        ),
      });

      const input = screen.getByRole('combobox');
      // The focus manager moves focus to the first control after mount, so wait
      // for that before moving focus into the field.
      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus(),
      );
      act(() => input.focus());
      await user.keyboard('j');
      await waitFor(() =>
        expect(screen.getByRole('listbox')).toBeInTheDocument(),
      );

      await user.keyboard('{Escape}');
      await waitFor(() =>
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument(),
      );
      expect(input).toHaveValue('j');
      expect(onClose).not.toHaveBeenCalled();

      await user.keyboard('{Escape}');
      expect(input).toHaveValue('');
      expect(onClose).not.toHaveBeenCalled();

      await user.keyboard('{Escape}');
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('closes an open Dropdown on Esc before it closes the modal', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      renderModal({
        onClose,
        children: (
          <Dropdown label="Options">
            <DropdownItemAction label="Action item" />
          </Dropdown>
        ),
      });

      await user.click(screen.getByRole('button', { name: 'Options' }));
      await waitFor(() => expect(screen.getByRole('menu')).toBeInTheDocument());

      await user.keyboard('{Escape}');
      await waitFor(() =>
        expect(screen.queryByRole('menu')).not.toBeInTheDocument(),
      );
      // The first Esc only dismissed the topmost layer.
      expect(onClose).not.toHaveBeenCalled();

      await user.keyboard('{Escape}');
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  describe('direction', () => {
    it('mirrors a local dir wrapper onto the portaled modal', async () => {
      render(
        <div dir="rtl">
          <Modal {...baseProps} />
        </div>,
      );
      // The modal is portaled to document.body, outside the dir wrapper.
      await waitFor(() =>
        expect(screen.getByRole('dialog').closest('[dir]')).toHaveAttribute(
          'dir',
          'rtl',
        ),
      );
    });

    it('defaults to ltr without a dir wrapper', async () => {
      renderModal();
      await waitFor(() =>
        expect(screen.getByRole('dialog').closest('[dir]')).toHaveAttribute(
          'dir',
          'ltr',
        ),
      );
    });

    it('lets an explicit dir prop override the mirrored direction', async () => {
      render(
        <div dir="rtl">
          <Modal {...baseProps} dir="ltr" />
        </div>,
      );
      await waitFor(() =>
        expect(screen.getByRole('dialog')).toHaveAttribute('dir', 'ltr'),
      );
    });
  });

  describe('actions', () => {
    it('renders the primary action with its label and handler', async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();
      renderModal({ primaryAction: { label: 'Publish', onClick } });
      const button = screen.getByRole('button', { name: 'Publish' });
      expect(button).toHaveClass('btn-primary');
      await user.click(button);
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('renders a destructive primary action as danger', () => {
      renderModal({ primaryAction: { label: 'Delete', variant: 'danger' } });
      expect(screen.getByRole('button', { name: 'Delete' })).toHaveClass(
        'btn-danger',
      );
    });

    it('renders the secondary action as an outline button only when given', () => {
      const { rerender } = renderModal();
      expect(
        screen.queryByRole('button', { name: 'Cancel' }),
      ).not.toBeInTheDocument();

      rerender(
        <Modal
          {...baseProps}
          secondaryAction={{ label: 'Cancel', onClick: () => {} }}
        />,
      );
      expect(screen.getByRole('button', { name: 'Cancel' })).toHaveClass(
        'btn-outline-secondary',
      );
    });

    it('puts the secondary action before the primary action', () => {
      renderModal({
        secondaryAction: { label: 'Cancel', onClick: () => {} },
      });
      const names = screen
        .getAllByRole('button')
        .map((button) => button.textContent);
      expect(names.indexOf('Cancel')).toBeLessThan(names.indexOf('Publish'));
    });

    it('runs the secondary onClick and never closes the modal itself', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      const onClick = vi.fn();
      renderModal({ onClose, secondaryAction: { label: 'Cancel', onClick } });
      await user.click(screen.getByRole('button', { name: 'Cancel' }));
      expect(onClick).toHaveBeenCalledTimes(1);
      expect(onClose).not.toHaveBeenCalled();
    });

    it('does not run a disabled secondary action', async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();
      renderModal({
        secondaryAction: { label: 'Cancel', disabled: true, onClick },
      });
      await user.click(screen.getByRole('button', { name: 'Cancel' }));
      expect(onClick).not.toHaveBeenCalled();
    });

    it('never closes the modal from the primary action', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      renderModal({ onClose });
      await user.click(screen.getByRole('button', { name: 'Publish' }));
      expect(onClose).not.toHaveBeenCalled();
    });

    it('does not submit forms by default', () => {
      renderModal();
      expect(screen.getByRole('button', { name: 'Publish' })).toHaveAttribute(
        'type',
        'button',
      );
    });
  });

  describe('footer content', () => {
    it('renders nothing extra by default', () => {
      const { baseElement } = renderModal();
      expect(
        baseElement.querySelector('.mds-modal__footer-content'),
      ).not.toBeInTheDocument();
    });

    it('renders supporting text as plain text', () => {
      renderModal({
        footerContent: { kind: 'supporting-text', text: '4 students selected' },
      });
      expect(screen.getByText('4 students selected')).toHaveClass(
        'mds-modal__supporting-text',
      );
    });

    it('renders a ghost button', async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();
      renderModal({
        footerContent: { kind: 'button', label: 'Preview', onClick },
      });
      const button = screen.getByRole('button', { name: 'Preview' });
      expect(button).toHaveClass('btn-ghost');
      await user.click(button);
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('renders a link', () => {
      renderModal({
        footerContent: {
          kind: 'link',
          label: 'What is MoodleNet?',
          href: '/help',
        },
      });
      expect(
        screen.getByRole('link', { name: 'What is MoodleNet?' }),
      ).toHaveAttribute('href', '/help');
    });

    it('renders a checkbox', () => {
      renderModal({
        footerContent: { kind: 'checkbox', label: 'Notify students by email' },
      });
      expect(
        screen.getByRole('checkbox', { name: 'Notify students by email' }),
      ).toBeInTheDocument();
    });
  });

  describe('focus', () => {
    it('moves focus into the modal on open', async () => {
      renderModal();
      await waitFor(() =>
        expect(screen.getByRole('dialog')).toContainElement(
          document.activeElement as HTMLElement,
        ),
      );
    });

    it('moves focus to initialFocusRef when given', async () => {
      const ref = createRef<HTMLButtonElement>();
      render(
        <Modal
          {...baseProps}
          initialFocusRef={ref}
          secondaryAction={{ label: 'Keep editing', ref, onClick: () => {} }}
        />,
      );
      await waitFor(() =>
        expect(
          screen.getByRole('button', { name: 'Keep editing' }),
        ).toHaveFocus(),
      );
    });

    it('returns focus to the opener when it closes', async () => {
      const user = userEvent.setup();
      const Harness = () => {
        const [open, setOpen] = useState(false);
        return (
          <>
            <button type="button" onClick={() => setOpen(true)}>
              Open modal
            </button>
            <Modal {...baseProps} open={open} onClose={() => setOpen(false)} />
          </>
        );
      };
      render(<Harness />);
      const opener = screen.getByRole('button', { name: 'Open modal' });

      await user.click(opener);
      await waitFor(() => expect(screen.getByRole('dialog')).toBeVisible());

      await user.keyboard('{Escape}');
      await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
      );
      await waitFor(() => expect(opener).toHaveFocus());
    });
  });
});
