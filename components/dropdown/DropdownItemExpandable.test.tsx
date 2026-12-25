import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DropdownMenu } from './Dropdown.js';
import { DropdownItemAction } from './DropdownItemAction.js';
import { DropdownItemExpandable } from './DropdownItemExpandable.js';

describe('DropdownItemExpandable: Unit Test', () => {
  it('opens and closes its submenu on click', async () => {
    const user = userEvent.setup();
    render(
      <DropdownItemExpandable label="Expand">
        <DropdownItemAction label="Sub action" />
      </DropdownItemExpandable>,
    );
    const item = screen.getByRole('menuitem', { name: 'Expand' });
    expect(item).toHaveAttribute('aria-expanded', 'false');

    await user.click(item);
    expect(item).toHaveAttribute('aria-expanded', 'true');
    await waitFor(() =>
      expect(
        screen.getByRole('menuitem', { name: 'Sub action' }),
      ).toBeInTheDocument(),
    );

    await user.click(item);
    expect(item).toHaveAttribute('aria-expanded', 'false');
    await waitFor(() =>
      expect(
        screen.queryByRole('menuitem', { name: 'Sub action' }),
      ).not.toBeInTheDocument(),
    );
  });

  it('closes the submenu on Escape', async () => {
    const user = userEvent.setup();
    render(
      <DropdownItemExpandable label="Expand" defaultOpen>
        <DropdownItemAction label="Sub action" />
      </DropdownItemExpandable>,
    );
    await waitFor(() =>
      expect(
        screen.getByRole('menuitem', { name: 'Sub action' }),
      ).toBeInTheDocument(),
    );
    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(
        screen.queryByRole('menuitem', { name: 'Sub action' }),
      ).not.toBeInTheDocument(),
    );
  });

  it('notifies onOpenChange', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <DropdownItemExpandable label="Expand" onOpenChange={onOpenChange}>
        <DropdownItemAction label="Sub action" />
      </DropdownItemExpandable>,
    );
    await user.click(screen.getByRole('menuitem', { name: 'Expand' }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it('does not open when no submenu children are provided', async () => {
    const user = userEvent.setup();
    render(<DropdownItemExpandable label="Expand" />);
    const item = screen.getByRole('menuitem', { name: 'Expand' });
    // No children - no popup semantics should be exposed.
    expect(item).not.toHaveAttribute('aria-haspopup');
    expect(item).not.toHaveAttribute('aria-expanded');
    await user.click(item);
    // Still no expanded state after click.
    expect(item).not.toHaveAttribute('aria-expanded');
  });
});

describe('DropdownItemExpandable: inline', () => {
  const renderInline = () =>
    render(
      <DropdownMenu aria-label="Parent">
        <DropdownItemExpandable label="More options" inline>
          <DropdownItemAction label="Child" />
        </DropdownItemExpandable>
      </DropdownMenu>,
    );

  it('renders the submenu inside the parent menu', async () => {
    const user = userEvent.setup();
    renderInline();
    await user.click(screen.getByRole('menuitem', { name: 'More options' }));
    const submenu = screen.getByRole('menu', { name: 'More options' });
    expect(screen.getByRole('menu', { name: 'Parent' })).toContainElement(
      submenu,
    );
    expect(submenu).toHaveClass('mds-dropdown-menu--inline');
    expect(submenu).not.toHaveAttribute('style');
  });

  it('opens with ArrowRight and closes with ArrowLeft, returning focus', async () => {
    const user = userEvent.setup();
    renderInline();
    const row = screen.getByRole('menuitem', { name: 'More options' });
    row.focus();
    await user.keyboard('{ArrowRight}');
    // Same as the floating submenu: focus lands on the panel, arrows then move
    // through its items.
    await waitFor(() =>
      expect(screen.getByRole('menu', { name: 'More options' })).toHaveFocus(),
    );
    await user.keyboard('{ArrowDown}');
    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: 'Child' })).toHaveFocus(),
    );
    await user.keyboard('{ArrowLeft}');
    expect(
      screen.queryByRole('menu', { name: 'More options' }),
    ).not.toBeInTheDocument();
    await waitFor(() => expect(row).toHaveFocus());
  });
});
