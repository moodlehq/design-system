import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Dropdown, DropdownMenu } from './Dropdown.js';
import { DropdownItemAction } from './DropdownItemAction.js';

const renderDropdown = (props = {}) =>
  render(
    <Dropdown label="Label" {...props}>
      <DropdownItemAction label="Action item" />
    </Dropdown>,
  );

describe('Dropdown: Unit Test', () => {
  it('applies the mds-dropdown class name', () => {
    const { container } = renderDropdown();
    expect(container.firstChild).toHaveClass('mds-dropdown');
  });

  it('starts closed and opens on trigger click', async () => {
    const user = userEvent.setup();
    renderDropdown();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Label' }));
    // Menu is portaled — use waitFor to let Floating UI position settle.
    await waitFor(() => expect(screen.getByRole('menu')).toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Label' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('labels the menu from the trigger', async () => {
    const user = userEvent.setup();
    renderDropdown();
    await user.click(screen.getByRole('button', { name: 'Label' }));
    await waitFor(() =>
      expect(screen.getByRole('menu', { name: 'Label' })).toBeInTheDocument(),
    );
  });

  it('closes on Escape', async () => {
    const user = userEvent.setup();
    renderDropdown({ defaultOpen: true });
    await waitFor(() => expect(screen.getByRole('menu')).toBeInTheDocument());
    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('menu')).not.toBeInTheDocument(),
    );
  });

  it('closes on an outside pointer press', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Dropdown label="Label" defaultOpen>
          <DropdownItemAction label="Action item" />
        </Dropdown>
        <button type="button">Outside</button>
      </>,
    );
    await waitFor(() => expect(screen.getByRole('menu')).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: 'Outside' }));
    await waitFor(() =>
      expect(screen.queryByRole('menu')).not.toBeInTheDocument(),
    );
  });

  it('supports controlled open state', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    renderDropdown({ open: false, onOpenChange });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Label' }));
    // Controlled: the menu stays closed until the consumer flips `open`.
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it.each([
    ['emphasis', 'sm', 'btn-secondary'],
    ['subtle', 'lg', 'btn-ghost'],
  ] as const)(
    'forwards trigger configuration (appearance "%s", size "%s")',
    (appearance, size, expectedClass) => {
      renderDropdown({ appearance, size });
      const trigger = screen.getByRole('button', { name: 'Label' });
      expect(trigger).toHaveClass(expectedClass);
      expect(trigger).toHaveClass(`mds-btn--size-${size}`);
    },
  );

  it('forwards extra props and the ref to the root element', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Dropdown label="Label" data-testid="dropdown" ref={ref}>
        <DropdownItemAction label="Action item" />
      </Dropdown>,
    );
    expect(screen.getByTestId('dropdown')).toHaveClass('mds-dropdown');
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
  });
});

describe('DropdownMenu: Unit Test', () => {
  it('applies the mds-dropdown-menu class and menu role', () => {
    render(<DropdownMenu aria-label="Menu" />);
    expect(screen.getByRole('menu')).toHaveClass('mds-dropdown-menu');
  });

  it('renders item children', () => {
    render(
      <DropdownMenu aria-label="Menu">
        <DropdownItemAction label="Action item" />
      </DropdownMenu>,
    );
    expect(
      screen.getByRole('menuitem', { name: 'Action item' }),
    ).toBeInTheDocument();
  });

  it('forwards extra props and the ref to the menu element', () => {
    const ref = createRef<HTMLDivElement>();
    render(<DropdownMenu aria-label="Menu" data-testid="menu" ref={ref} />);
    expect(screen.getByTestId('menu')).toBe(screen.getByRole('menu'));
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
  });
});

describe('Dropdown: rendering inline', () => {
  it('portals the menu to the body by default', async () => {
    const { container } = renderDropdown({ defaultOpen: true });
    const menu = await screen.findByRole('menu');
    expect(container).not.toContainElement(menu);
  });

  it('renders the menu inside the root element when portal is false', async () => {
    const { container } = renderDropdown({ defaultOpen: true, portal: false });
    const menu = await screen.findByRole('menu');
    expect(container.firstChild).toContainElement(menu);
  });

  it('keeps a closed menu in the DOM but hidden when keepMounted is set', async () => {
    const user = userEvent.setup();
    const { container } = renderDropdown({ portal: false, keepMounted: true });
    const menu = container.querySelector('[role="menu"]');
    expect(menu).toHaveAttribute('hidden');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Label' }));
    expect(menu).not.toHaveAttribute('hidden');

    await user.keyboard('{Escape}');
    expect(menu).toHaveAttribute('hidden');
    expect(menu).toBeInTheDocument();
  });

  it('moves focus through the items of a keepMounted menu once opened', async () => {
    const user = userEvent.setup();
    renderDropdown({ portal: false, keepMounted: true });
    screen.getByRole('button', { name: 'Label' }).focus();
    await user.keyboard('{ArrowDown}');
    await waitFor(() =>
      expect(
        screen.getByRole('menuitem', { name: 'Action item' }),
      ).toHaveFocus(),
    );
  });
});
