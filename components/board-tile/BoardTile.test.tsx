import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { BoardTileLabels, BoardTileProps } from './BoardTile.js';
import { BoardTile } from './BoardTile.js';

const labels: BoardTileLabels = {
  move: 'Move Timeline',
  resize: 'Resize Timeline',
  moveInstructions: 'Move with the arrow keys.',
  resizeInstructions: 'Resize with the arrow keys.',
  up: 'Up',
  down: 'Down',
  left: 'Left',
  right: 'Right',
  moveControls: 'Move controls',
  resizeControls: 'Resize controls',
  hidden: 'Hidden from students',
  remove: 'Remove Timeline',
  actions: 'Timeline actions',
};

const renderTile = (props: Partial<BoardTileProps> = {}) =>
  render(
    <BoardTile
      title="Block title"
      labels={labels}
      content="Block content goes in this slot."
      {...props}
    />,
  );

// Holds `interaction` the way a dashboard does: picked up on activate, cleared
// on commit or cancel. Every event is also passed to `onInteraction`.
const Dashboard = ({ onInteraction, ...props }: Partial<BoardTileProps>) => {
  const [interaction, setInteraction] =
    useState<BoardTileProps['interaction']>(null);
  return (
    <BoardTile
      title="Block title"
      labels={labels}
      editing
      {...props}
      interaction={interaction}
      onInteraction={(event) => {
        if (event.type === 'activate') {
          setInteraction({ mode: event.mode, phase: 'picked' });
        }
        if (event.type === 'commit' || event.type === 'cancel') {
          setInteraction(null);
        }
        onInteraction?.(event);
      }}
    />
  );
};

describe('BoardTile', () => {
  it('applies the mds-board-tile class and renders the title and content', () => {
    renderTile();
    const tile = screen.getByRole('region', { name: 'Block title' });
    expect(tile).toHaveClass('mds-board-tile');
    expect(
      screen.getByRole('heading', { name: 'Block title' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Block content goes in this slot.'),
    ).toBeInTheDocument();
  });

  it('forwards extra props and the ref to the section', () => {
    const ref = { current: null as HTMLElement | null };
    renderTile({
      ref,
      'data-testid': 'tile',
      'aria-describedby': 'hint',
      id: 'block-1',
      className: 'host-class',
      style: { gridColumn: '2 / span 2' },
      'data-block-id': '7',
    } as Partial<BoardTileProps>);
    const tile = screen.getByTestId('tile');
    expect(tile).toHaveAttribute('id', 'block-1');
    expect(tile).toHaveClass('host-class');
    expect(tile).toHaveStyle({ gridColumn: '2 / span 2' });
    expect(tile).toHaveAttribute('data-block-id', '7');
    expect(tile.tagName).toBe('SECTION');
    expect(ref.current).toBe(tile);
    expect(tile).toHaveAttribute('aria-describedby', 'hint');
  });

  it('honours a plain aria-label as the accessible name', () => {
    renderTile({ 'aria-label': 'Plain label block' });
    expect(
      screen.getByRole('region', { name: 'Plain label block' }),
    ).not.toHaveAttribute('aria-labelledby');
  });

  it('does not describe a handle with its own name, only its instructions', () => {
    renderTile({ editing: true });
    const handle = screen.getByRole('button', { name: labels.move });
    const describedBy = (handle.getAttribute('aria-describedby') ?? '')
      .split(/\s+/)
      .filter(Boolean);
    expect(describedBy).toHaveLength(1);
    expect(describedBy[0]).toContain('move-instructions');
  });

  it('uses a caller ariaLabel as the accessible name', () => {
    renderTile({ ariaLabel: 'Timeline block' });
    expect(
      screen.getByRole('region', { name: 'Timeline block' }),
    ).toBeInTheDocument();
  });

  it('hides editing controls in view mode', () => {
    renderTile();
    expect(
      screen.queryByRole('button', { name: labels.move }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: labels.resize }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(labels.hidden)).not.toBeInTheDocument();
  });

  it('shows handles, remove, and actions while editing', () => {
    renderTile({
      editing: true,
      onRemove: vi.fn(),
      actions: [{ id: 'configure', label: 'Configure Timeline block' }],
    });
    const tile = screen.getByRole('region', { name: 'Block title' });
    expect(tile).toHaveClass('mds-board-tile--editing');
    expect(screen.getByRole('button', { name: labels.move })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByRole('button', { name: labels.resize })).toHaveAttribute(
      'aria-describedby',
      expect.stringContaining('resize-instructions'),
    );
    expect(
      screen.getByRole('button', { name: labels.remove }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: labels.actions }),
    ).toBeInTheDocument();
  });

  it('passes data-* attributes through to an action and ignores other names', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    renderTile({
      editing: true,
      actions: [
        {
          id: 'hide',
          label: 'Hide block',
          onClick,
          // A plain-JS consumer is not held to the `data-*` type.
          attributes: {
            'data-action': 'hide',
            'data-blockid': '7',
            role: 'link',
          } as unknown as Record<`data-${string}`, string>,
        },
      ],
    });
    await user.click(screen.getByRole('button', { name: labels.actions }));
    const item = screen.getByRole('menuitem', { name: 'Hide block' });
    expect(item).toHaveAttribute('data-action', 'hide');
    expect(item).toHaveAttribute('data-blockid', '7');
    // `role` is not a data attribute, so the item keeps its own role.
    expect(item).toHaveAttribute('role', 'menuitem');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('data-*'));
    await user.click(item);
    expect(onClick).toHaveBeenCalledOnce();
    warn.mockRestore();
  });

  it('applies the hidden class and badge', () => {
    renderTile({ hidden: true, editing: true });
    expect(screen.getByRole('region', { name: 'Block title' })).toHaveClass(
      'mds-board-tile--hidden',
    );
    expect(screen.getByText(labels.hidden)).toBeInTheDocument();
  });

  it('applies the active look for a dragging handle without direction arrows', () => {
    renderTile({
      editing: true,
      interaction: { mode: 'move', phase: 'dragging' },
    });
    const tile = screen.getByRole('region', { name: 'Block title' });
    expect(tile).toHaveClass('mds-board-tile--active');
    expect(tile).toHaveClass('mds-board-tile--move');
    expect(tile).toHaveClass('mds-board-tile--dragging');
    expect(screen.getByRole('button', { name: labels.move })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(
      screen.queryByRole('button', { name: labels.up }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('group', { name: labels.moveControls }),
    ).not.toBeInTheDocument();
  });
  it('falls back when the interaction mode is invalid and warns in development', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    renderTile({
      editing: true,
      // @ts-expect-error — intentional invalid value
      interaction: { mode: 'drag', phase: 'picked' },
    });
    const tile = screen.getByRole('region', { name: 'Block title' });
    expect(tile).not.toHaveClass('mds-board-tile--active');
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('Invalid interaction mode'),
    );
    warn.mockRestore();
  });
  it('warns when children are passed and does not render them', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <BoardTile title="Block title" labels={labels}>
        {'Ignored child'}
      </BoardTile>,
    );
    expect(screen.queryByText('Ignored child')).not.toBeInTheDocument();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('children'));
    warn.mockRestore();
  });

  it('appends a consumer className', () => {
    renderTile({ className: 'custom-tile' });
    expect(screen.getByRole('region', { name: 'Block title' })).toHaveClass(
      'custom-tile',
    );
  });

  it('calls onRemove when the remove button is pressed', async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    renderTile({ editing: true, onRemove });
    await user.click(screen.getByRole('button', { name: labels.remove }));
    expect(onRemove).toHaveBeenCalledOnce();
  });

  describe('remove and actions tooltips', () => {
    const actions = [{ label: 'Edit settings', onClick: () => undefined }];
    // Tooltip bubbles stay in the DOM and only carry data-open while shown.
    const openTooltips = () =>
      screen
        .queryAllByRole('tooltip', { hidden: true })
        .filter((bubble) => bubble.hasAttribute('data-open'));
    const allTooltips = () => screen.getAllByRole('tooltip', { hidden: true });

    it('shows the label as a tooltip on hover, without repeating it as a description', async () => {
      const user = userEvent.setup();
      renderTile({ editing: true, onRemove: () => undefined, actions });
      for (const name of [labels.remove, labels.actions]) {
        const button = screen.getByRole('button', { name });
        await user.hover(button);
        // Tooltip waits 200ms after hover before it opens.
        await waitFor(() => expect(openTooltips()).toHaveLength(1));
        expect(openTooltips()[0]).toHaveTextContent(name);
        expect(button).not.toHaveAccessibleDescription(name);
        await user.unhover(button);
      }
    });

    it('keeps the tooltip closed while the actions menu is open', async () => {
      const user = userEvent.setup();
      renderTile({ editing: true, actions });
      const trigger = screen.getByRole('button', { name: labels.actions });
      await user.click(trigger);
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByRole('menu')).toBeInTheDocument();
      expect(openTooltips()).toHaveLength(0);
    });

    it('adds no tooltip when there is no label', () => {
      renderTile({ editing: true, onRemove: () => undefined, actions });
      const withLabels = allTooltips().length;
      cleanup();
      renderTile({
        editing: true,
        onRemove: () => undefined,
        actions,
        labels: { ...labels, remove: undefined, actions: undefined },
      });
      // The two handle tooltips remain; remove and actions are gone.
      expect(allTooltips()).toHaveLength(withLabels - 2);
    });
  });

  it('picks up, moves, and cancels from the keyboard', async () => {
    const user = userEvent.setup();
    const onInteraction = vi.fn();
    render(<Dashboard onInteraction={onInteraction} />);
    const move = screen.getByRole('button', { name: labels.move });
    move.focus();
    await user.keyboard('{Enter}');
    expect(onInteraction).toHaveBeenLastCalledWith({
      type: 'activate',
      mode: 'move',
      source: 'keyboard',
    });
    expect(move).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: labels.up })).toBeInTheDocument();
    await user.keyboard('{ArrowLeft}');
    expect(onInteraction).toHaveBeenLastCalledWith({
      type: 'direction',
      mode: 'move',
      horizontal: -1,
      vertical: 0,
      source: 'keyboard',
    });
    await user.keyboard('{Escape}');
    expect(onInteraction).toHaveBeenLastCalledWith({
      type: 'cancel',
      mode: 'move',
    });
    expect(move).toHaveAttribute('aria-pressed', 'false');
    await user.keyboard(' ');
    expect(onInteraction).toHaveBeenLastCalledWith({
      type: 'activate',
      mode: 'move',
      source: 'keyboard',
    });
    await user.keyboard('{Enter}');
    expect(onInteraction).toHaveBeenLastCalledWith({
      type: 'commit',
      mode: 'move',
      source: 'keyboard',
    });
  });
  it('commits when focus leaves the pressed handle', () => {
    const onInteraction = vi.fn();
    renderTile({
      editing: true,
      interaction: { mode: 'move', phase: 'picked' },
      onInteraction,
    });
    screen.getByRole('button', { name: labels.move }).focus();
    screen.getByRole('button', { name: labels.resize }).focus();
    expect(onInteraction).toHaveBeenCalledWith({
      type: 'commit',
      mode: 'move',
      source: 'blur',
    });
  });
  it('nudges from a direction button after the resize grip is clicked', async () => {
    const user = userEvent.setup();
    const onInteraction = vi.fn();
    render(<Dashboard onInteraction={onInteraction} />);
    await user.click(screen.getByRole('button', { name: labels.resize }));
    const down = screen.getByRole('button', { name: labels.down });
    expect(down).toHaveAttribute('tabindex', '-1');
    await user.click(down);
    expect(onInteraction).toHaveBeenLastCalledWith({
      type: 'direction',
      mode: 'resize',
      horizontal: 0,
      vertical: 1,
      source: 'button',
    });
    expect(
      screen.queryByRole('button', { name: labels.up }),
    ).toBeInTheDocument();
  });
  it('starts a move from a header drag past the threshold', () => {
    const onInteraction = vi.fn();
    renderTile({ editing: true, onInteraction });
    const header = document.querySelector('.mds-board-tile-header');
    expect(header).not.toBeNull();
    fireEvent.pointerDown(header as Element, {
      button: 0,
      clientX: 0,
      clientY: 0,
    });
    fireEvent.pointerMove(window, { clientX: 2, clientY: 0 });
    expect(onInteraction).not.toHaveBeenCalled();
    fireEvent.pointerMove(window, { clientX: 8, clientY: 1 });
    expect(onInteraction).toHaveBeenCalledOnce();
    expect(onInteraction).toHaveBeenCalledWith({
      type: 'dragstart',
      mode: 'move',
      event: expect.objectContaining({ clientX: 0, clientY: 0 }),
      source: 'header',
    });
  });
  it('does not start a header drag from a control or outside edit mode', () => {
    const onInteraction = vi.fn();
    const { unmount } = renderTile({
      editing: true,
      onRemove: vi.fn(),
      onInteraction,
    });
    fireEvent.pointerDown(screen.getByRole('button', { name: labels.remove }), {
      button: 0,
      clientX: 0,
      clientY: 0,
    });
    fireEvent.pointerMove(window, { clientX: 20, clientY: 0 });
    expect(onInteraction).not.toHaveBeenCalled();
    unmount();

    renderTile({ onInteraction });
    const header = document.querySelector('.mds-board-tile-header');
    fireEvent.pointerDown(header as Element, {
      button: 0,
      clientX: 0,
      clientY: 0,
    });
    fireEvent.pointerMove(window, { clientX: 20, clientY: 0 });
    expect(onInteraction).not.toHaveBeenCalled();
  });
  it('clears the pointer-focus mark when the handle blurs', () => {
    renderTile({ editing: true });
    const move = screen.getByRole('button', { name: labels.move });
    fireEvent.pointerDown(move, { button: 0, clientX: 1, clientY: 1 });
    expect(move).toHaveAttribute('data-pointer-focus', 'true');
    fireEvent.blur(move);
    expect(move).not.toHaveAttribute('data-pointer-focus');
    fireEvent.pointerUp(window);
  });

  it('picks up a handle on click and shows its arrows, then drops on a second click', async () => {
    const user = userEvent.setup();
    render(<Dashboard />);
    const move = screen.getByRole('button', { name: labels.move });
    await user.click(move);
    expect(move).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: labels.up })).toBeInTheDocument();
    await user.click(move);
    expect(move).toHaveAttribute('aria-pressed', 'false');
    expect(
      screen.queryByRole('button', { name: labels.up }),
    ).not.toBeInTheDocument();

    const resize = screen.getByRole('button', { name: labels.resize });
    await user.click(resize);
    expect(resize).toHaveAttribute('aria-pressed', 'true');
    expect(move).toHaveAttribute('aria-pressed', 'false');
    expect(
      screen.getByRole('button', { name: labels.down }),
    ).toBeInTheDocument();
  });
  it('reports a drag, not a pickup, when a handle press passes the threshold', () => {
    const onInteraction = vi.fn();
    renderTile({ editing: true, onInteraction });
    const move = screen.getByRole('button', { name: labels.move });
    fireEvent.pointerDown(move, { button: 0, clientX: 4, clientY: 6 });
    expect(onInteraction).not.toHaveBeenCalled();
    fireEvent.pointerMove(window, { clientX: 20, clientY: 6 });
    expect(onInteraction).toHaveBeenCalledWith({
      type: 'dragstart',
      mode: 'move',
      event: expect.objectContaining({ clientX: 4, clientY: 6 }),
      source: 'handle',
    });
    fireEvent.pointerUp(window);
    expect(onInteraction).toHaveBeenCalledOnce();
    expect(
      screen.queryByRole('button', { name: labels.up }),
    ).not.toBeInTheDocument();
  });
  it('exposes the interaction phase as data-phase, including under reduced motion', () => {
    const { rerender } = renderTile({ editing: true });
    const tile = () => screen.getByRole('region', { name: 'Block title' });
    expect(tile()).not.toHaveAttribute('data-phase');
    const withPhase = (phase: 'picked' | 'dragging' | 'dropped') => (
      <BoardTile
        title="Block title"
        labels={labels}
        editing
        interaction={{ mode: 'move', phase }}
      />
    );
    rerender(withPhase('picked'));
    expect(tile()).toHaveAttribute('data-phase', 'picked');
    rerender(withPhase('dragging'));
    expect(tile()).toHaveAttribute('data-phase', 'dragging');

    const original = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })) as unknown as typeof window.matchMedia;
    rerender(withPhase('dropped'));
    // Nothing plays, so there is no class, but the phase is still observable.
    expect(tile()).toHaveAttribute('data-phase', 'dropped');
    expect(tile()).not.toHaveClass('mds-board-tile--dropped');
    window.matchMedia = original;
  });

  it('renders an action with href and attributes as a link a document listener can see', async () => {
    const user = userEvent.setup();
    const seen: Array<{ href: string | null; action: string | null }> = [];
    const listener = (event: MouseEvent) => {
      // A delegated handler reads the attributes off the clicked item and
      // cancels the navigation itself, as Moodle's core handlers do.
      const item =
        event.target instanceof Element
          ? event.target.closest('[data-action]')
          : null;
      if (!item) return;
      seen.push({
        href: item.getAttribute('href'),
        action: item.getAttribute('data-action'),
      });
      event.preventDefault();
    };
    document.addEventListener('click', listener);
    renderTile({
      editing: true,
      actions: [
        {
          id: 'configure',
          label: 'Configure block',
          href: 'https://example.test/configure',
          attributes: { 'data-action': 'configure', 'data-blockid': '7' },
        },
      ],
    });
    await user.click(screen.getByRole('button', { name: labels.actions }));
    const item = screen.getByRole('menuitem', { name: 'Configure block' });
    expect(item.tagName).toBe('A');
    expect(item).toHaveAttribute('href', 'https://example.test/configure');
    await user.click(item);
    document.removeEventListener('click', listener);
    expect(seen).toEqual([
      { href: 'https://example.test/configure', action: 'configure' },
    ]);
  });

  describe('a header press while a handle is picked up', () => {
    const headerOf = () =>
      document.querySelector('.mds-board-tile-header') as Element;
    const tileWith = (
      onInteraction: ReturnType<typeof vi.fn>,
      interaction: BoardTileProps['interaction'],
    ) => (
      <BoardTile
        title="Block title"
        labels={labels}
        editing
        interaction={interaction}
        onInteraction={onInteraction}
      />
    );
    const types = (onInteraction: ReturnType<typeof vi.fn>) =>
      onInteraction.mock.calls.map(([event]) => event.type);

    it('commits the pickup on the press, even when it never becomes a drag', () => {
      const onInteraction = vi.fn();
      render(tileWith(onInteraction, { mode: 'resize', phase: 'picked' }));
      fireEvent.pointerDown(headerOf(), { button: 0, clientX: 4, clientY: 4 });
      expect(onInteraction).toHaveBeenCalledWith({
        type: 'commit',
        mode: 'resize',
        source: 'blur',
      });
      fireEvent.pointerUp(window);
      expect(types(onInteraction)).toEqual(['commit']);
    });

    it('reports commit, then holds the drag until the pickup clears', () => {
      const onInteraction = vi.fn();
      const { rerender } = render(
        tileWith(onInteraction, { mode: 'move', phase: 'picked' }),
      );
      fireEvent.pointerDown(headerOf(), { button: 0, clientX: 4, clientY: 4 });
      fireEvent.pointerMove(window, { clientX: 30, clientY: 4 });
      expect(types(onInteraction)).toEqual(['commit']);

      rerender(tileWith(onInteraction, null));
      expect(types(onInteraction)).toEqual(['commit', 'dragstart']);
      expect(onInteraction).toHaveBeenLastCalledWith({
        type: 'dragstart',
        mode: 'move',
        event: expect.objectContaining({ clientX: 4, clientY: 4 }),
        source: 'header',
      });
    });

    it('starts the drag at once when the host cleared the pickup before it moved', () => {
      const onInteraction = vi.fn();
      const { rerender } = render(
        tileWith(onInteraction, { mode: 'resize', phase: 'picked' }),
      );
      fireEvent.pointerDown(headerOf(), { button: 0, clientX: 4, clientY: 4 });
      rerender(tileWith(onInteraction, null));
      fireEvent.pointerMove(window, { clientX: 30, clientY: 4 });
      expect(types(onInteraction)).toEqual(['commit', 'dragstart']);
    });

    it('sends no commit when nothing is picked up', () => {
      const onInteraction = vi.fn();
      render(tileWith(onInteraction, null));
      fireEvent.pointerDown(headerOf(), { button: 0, clientX: 4, clientY: 4 });
      fireEvent.pointerUp(window);
      expect(onInteraction).not.toHaveBeenCalled();
    });
  });

  it('starts a handle drag at once when the host cleared the other pickup before it moved', () => {
    const onInteraction = vi.fn();
    const view = (interaction: BoardTileProps['interaction']) => (
      <BoardTile
        title="Block title"
        labels={labels}
        editing
        interaction={interaction}
        onInteraction={onInteraction}
      />
    );
    const { rerender } = render(view({ mode: 'resize', phase: 'picked' }));
    fireEvent.pointerDown(screen.getByRole('button', { name: labels.move }), {
      button: 0,
      clientX: 4,
      clientY: 6,
    });
    rerender(view(null));
    fireEvent.pointerMove(window, { clientX: 20, clientY: 6 });
    expect(onInteraction).toHaveBeenCalledWith({
      type: 'dragstart',
      mode: 'move',
      event: expect.objectContaining({ clientX: 4, clientY: 6 }),
      source: 'handle',
    });
  });

  // A host that saves on `commit` clears the pickup late, and ignores a drag
  // that starts while a pickup is still open.
  describe.each([
    { picked: 'resize', dragged: 'move' },
    { picked: 'move', dragged: 'resize' },
  ] as const)(
    'dragging the $dragged handle while $picked is picked up',
    ({ picked, dragged }) => {
      const pickedState = { mode: picked, phase: 'picked' } as const;
      const press = () => {
        const onInteraction = vi.fn();
        const view = renderTile({
          editing: true,
          interaction: pickedState,
          onInteraction,
        });
        const handle = screen.getByRole('button', { name: labels[dragged] });
        fireEvent.pointerDown(handle, { button: 0, clientX: 4, clientY: 6 });
        fireEvent.pointerMove(window, { clientX: 20, clientY: 6 });
        const rerenderWith = (interaction: BoardTileProps['interaction']) =>
          view.rerender(
            <BoardTile
              title="Block title"
              labels={labels}
              editing
              interaction={interaction}
              onInteraction={onInteraction}
            />,
          );
        return { onInteraction, rerenderWith };
      };
      const dragstarts = (onInteraction: ReturnType<typeof vi.fn>) =>
        onInteraction.mock.calls.filter(
          ([event]) => event.type === 'dragstart',
        );

      it('holds the drag until the pickup clears, then reports it once', () => {
        const { onInteraction, rerenderWith } = press();
        expect(dragstarts(onInteraction)).toHaveLength(0);

        rerenderWith(null);
        expect(dragstarts(onInteraction)).toEqual([
          [
            {
              type: 'dragstart',
              mode: dragged,
              event: expect.objectContaining({ clientX: 4, clientY: 6 }),
              source: 'handle',
            },
          ],
        ]);

        // Nothing is left pending to fire again.
        rerenderWith(pickedState);
        rerenderWith(null);
        expect(dragstarts(onInteraction)).toHaveLength(1);
      });

      it('reports the drag when the pickup ends as dropped', () => {
        const { onInteraction, rerenderWith } = press();
        rerenderWith({ mode: picked, phase: 'dropped' });
        expect(dragstarts(onInteraction)).toHaveLength(1);
      });

      it('drops the held drag when the pointer is released first', () => {
        const { onInteraction, rerenderWith } = press();
        fireEvent.pointerUp(window);
        rerenderWith(null);
        expect(dragstarts(onInteraction)).toHaveLength(0);
      });

      it('drops the held drag when the pointer is cancelled first', () => {
        const { onInteraction, rerenderWith } = press();
        fireEvent.pointerCancel(window);
        rerenderWith(null);
        expect(dragstarts(onInteraction)).toHaveLength(0);
      });
    },
  );
  it('treats a handle press that stays under the threshold as a click', () => {
    const onInteraction = vi.fn();
    renderTile({ editing: true, onInteraction });
    const resize = screen.getByRole('button', { name: labels.resize });
    fireEvent.pointerDown(resize, { button: 0, clientX: 2, clientY: 2 });
    fireEvent.pointerMove(window, { clientX: 4, clientY: 3 });
    fireEvent.pointerUp(window);
    expect(onInteraction).toHaveBeenCalledOnce();
    expect(onInteraction).toHaveBeenCalledWith({
      type: 'activate',
      mode: 'resize',
      source: 'pointer',
    });
  });
  it('drops a pressed handle when the second pointer press is released', () => {
    const onInteraction = vi.fn();
    renderTile({
      editing: true,
      interaction: { mode: 'move', phase: 'picked' },
      onInteraction,
    });
    fireEvent.pointerDown(screen.getByRole('button', { name: labels.move }), {
      button: 0,
    });
    // Nothing drops on the down-event (WCAG 2.5.2 Pointer Cancellation).
    expect(onInteraction).not.toHaveBeenCalled();
    fireEvent.pointerUp(window);
    expect(onInteraction).toHaveBeenCalledOnce();
    expect(onInteraction).toHaveBeenCalledWith({
      type: 'commit',
      mode: 'move',
      source: 'pointer',
    });
  });
  it('does not drop when the second pointer press is cancelled', () => {
    const onInteraction = vi.fn();
    renderTile({
      editing: true,
      interaction: { mode: 'move', phase: 'picked' },
      onInteraction,
    });
    fireEvent.pointerDown(screen.getByRole('button', { name: labels.move }), {
      button: 0,
    });
    fireEvent.pointerCancel(window);
    fireEvent.pointerUp(window);
    expect(onInteraction).not.toHaveBeenCalled();
  });

  describe('drop playback', () => {
    const endSpin = (container: HTMLElement) => {
      const end = new Event('animationend', { bubbles: true });
      Object.defineProperty(end, 'animationName', {
        value: 'mds-board-tile-drop-spin-2',
      });
      // The tile ends the drop through state, so flush it.
      act(() => {
        container
          .querySelector('.mds-board-tile-drop-outline')
          ?.dispatchEvent(end);
      });
    };
    const droppedTile = (key?: string | number) => (
      <BoardTile
        title="Block title"
        labels={labels}
        editing
        interaction={{ mode: 'move', phase: 'dropped', key }}
      />
    );
    const tile = () => screen.getByRole('region', { name: 'Block title' });

    it('plays the drop once and ends it itself when the spin finishes', () => {
      const onInteraction = vi.fn();
      const { container } = renderTile({
        interaction: { mode: 'move', phase: 'dropped' },
        onInteraction,
      });
      expect(tile()).toHaveClass('mds-board-tile--dropped');
      // The released handle is not Active.
      expect(tile()).not.toHaveClass('mds-board-tile--active');
      expect(
        container.querySelector('.mds-board-tile-drop-outline'),
      ).not.toBeNull();

      endSpin(container);
      expect(tile()).not.toHaveClass('mds-board-tile--dropped');
      expect(
        container.querySelector('.mds-board-tile-drop-outline'),
      ).toBeNull();
      // Nothing is reported: the host has nothing to clear.
      expect(onInteraction).not.toHaveBeenCalled();
    });

    it('does not replay when the host re-renders with the drop still set', () => {
      const { container, rerender } = render(droppedTile());
      endSpin(container);
      rerender(droppedTile());
      expect(tile()).not.toHaveClass('mds-board-tile--dropped');
      expect(
        container.querySelector('.mds-board-tile-drop-outline'),
      ).toBeNull();
    });

    it('plays again when the key changes while still dropped', () => {
      const { container, rerender } = render(droppedTile(1));
      const first = container.querySelector('.mds-board-tile-drop-outline');
      endSpin(container);
      rerender(droppedTile(2));
      expect(tile()).toHaveClass('mds-board-tile--dropped');
      const second = container.querySelector('.mds-board-tile-drop-outline');
      expect(second).not.toBeNull();
      expect(second).not.toBe(first);
    });

    it('restarts a drop that is still playing when the key changes', () => {
      const { container, rerender } = render(droppedTile(1));
      const first = container.querySelector('.mds-board-tile-drop-outline');
      rerender(droppedTile(2));
      const second = container.querySelector('.mds-board-tile-drop-outline');
      expect(second).not.toBe(first);
      expect(
        container.querySelectorAll('.mds-board-tile-drop-outline'),
      ).toHaveLength(1);
    });

    it('plays again after the interaction has gone through another phase', () => {
      const { container, rerender } = render(droppedTile());
      endSpin(container);
      rerender(
        <BoardTile
          title="Block title"
          labels={labels}
          editing
          interaction={{ mode: 'move', phase: 'picked' }}
        />,
      );
      rerender(droppedTile());
      expect(tile()).toHaveClass('mds-board-tile--dropped');
      expect(
        container.querySelector('.mds-board-tile-drop-outline'),
      ).not.toBeNull();
    });

    it('cuts a drop short when the tile is picked up again', () => {
      const { container, rerender } = render(droppedTile());
      rerender(
        <BoardTile
          title="Block title"
          labels={labels}
          editing
          interaction={{ mode: 'move', phase: 'picked' }}
        />,
      );
      expect(tile()).not.toHaveClass('mds-board-tile--dropped');
      expect(
        container.querySelector('.mds-board-tile-drop-outline'),
      ).toBeNull();
    });

    describe('key', () => {
      const withState = (mode: 'move' | 'resize', key?: string | number) => (
        <BoardTile
          title="Block title"
          labels={labels}
          editing
          interaction={{ mode, phase: 'dropped', key }}
        />
      );
      const settled = () => {
        const view = render(withState('move', undefined));
        endSpin(view.container);
        return view;
      };
      const playing = (container: HTMLElement) =>
        container.querySelector('.mds-board-tile-drop-outline') !== null;

      it('treats undefined and an empty string as the same key', () => {
        const { container, rerender } = settled();
        rerender(withState('move', ''));
        expect(playing(container)).toBe(false);
      });

      it('treats 0 as an ordinary key, not as no key', () => {
        const { container, rerender } = settled();
        rerender(withState('move', 0));
        expect(playing(container)).toBe(true);
        endSpin(container);
        rerender(withState('move', 0));
        expect(playing(container)).toBe(false);
      });

      it('plays again when the mode changes', () => {
        const { container, rerender } = settled();
        rerender(withState('resize', undefined));
        expect(playing(container)).toBe(true);
      });

      it('ignores the key while picked up or dragging', () => {
        const { rerender } = render(withState('move', 1));
        const picked = (key: number) => (
          <BoardTile
            title="Block title"
            labels={labels}
            editing
            interaction={{ mode: 'move', phase: 'picked', key }}
          />
        );
        rerender(picked(1));
        rerender(picked(2));
        expect(tile()).not.toHaveClass('mds-board-tile--dropped');
        expect(tile()).toHaveAttribute('data-phase', 'picked');
      });
    });

    it('plays nothing when reduced motion is requested', () => {
      const original = window.matchMedia;
      window.matchMedia = vi.fn().mockImplementation((query: string) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })) as unknown as typeof window.matchMedia;
      const { container } = render(droppedTile());
      expect(tile()).not.toHaveClass('mds-board-tile--dropped');
      expect(
        container.querySelector('.mds-board-tile-drop-outline'),
      ).toBeNull();
      window.matchMedia = original;
    });
  });

  it('announces a caller-supplied status message', () => {
    renderTile({ statusMessage: 'Timeline moved right' });
    expect(screen.getByRole('status')).toHaveTextContent(
      'Timeline moved right',
    );
  });

  it('reports an assistive click as its own source', () => {
    const onInteraction = vi.fn();
    renderTile({ editing: true, onInteraction });
    // detail 0 is a click with no pointer gesture, as assistive technology sends.
    fireEvent.click(screen.getByRole('button', { name: labels.move }), {
      detail: 0,
    });
    expect(onInteraction).toHaveBeenCalledWith({
      type: 'activate',
      mode: 'move',
      source: 'assistive',
    });
  });
  it('shows the direction buttons only for the picked-up handle', () => {
    const { rerender } = render(
      <BoardTile
        title="Block title"
        labels={labels}
        editing
        interaction={{ mode: 'move', phase: 'picked' }}
      />,
    );
    expect(
      screen.getByRole('group', { name: labels.moveControls }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('group', { name: labels.resizeControls }),
    ).not.toBeInTheDocument();

    rerender(
      <BoardTile
        title="Block title"
        labels={labels}
        editing
        interaction={{ mode: 'resize', phase: 'picked' }}
      />,
    );
    expect(
      screen.getByRole('group', { name: labels.resizeControls }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('group', { name: labels.moveControls }),
    ).not.toBeInTheDocument();
  });
  it('shows no direction buttons while dragging, and no interaction at rest', () => {
    const { rerender } = renderTile({
      editing: true,
      interaction: { mode: 'move', phase: 'dragging' },
    });
    expect(
      screen.queryByRole('button', { name: labels.up }),
    ).not.toBeInTheDocument();
    rerender(<BoardTile title="Block title" labels={labels} editing />);
    expect(
      screen.queryByRole('button', { name: labels.up }),
    ).not.toBeInTheDocument();
  });
  it('keeps the left and right direction buttons on screen edges in RTL', async () => {
    const user = userEvent.setup();
    const onInteraction = vi.fn();
    render(
      <div dir="rtl">
        <Dashboard onInteraction={onInteraction} />
      </div>,
    );
    screen.getByRole('button', { name: labels.move }).focus();
    await user.keyboard('{Enter}');
    // The dashboard interprets columns in RTL; the tile only reports screen sides.
    await user.click(screen.getByRole('button', { name: labels.left }));
    expect(onInteraction).toHaveBeenLastCalledWith(
      expect.objectContaining({
        type: 'direction',
        horizontal: -1,
        vertical: 0,
      }),
    );
    await user.click(screen.getByRole('button', { name: labels.right }));
    expect(onInteraction).toHaveBeenLastCalledWith(
      expect.objectContaining({
        type: 'direction',
        horizontal: 1,
        vertical: 0,
      }),
    );
  });
});
