import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useRef, useState } from 'react';
import { expect, waitFor, within } from 'storybook/test';
import type { BoardTileInteraction } from './BoardTile.js';
import { BoardTile } from './BoardTile.js';
import {
  actions,
  actionsAr,
  content,
  contentAr,
  labels,
  labelsAr,
} from './story-fixtures.js';

/*
 * BoardTile only reports events. The dashboard owns the grid, the drag
 * coordinates, and the `interaction` state. This host is a deliberately small
 * stand-in for that: a 3 x 2 grid with cell snap
 * and no collision pushing. A move or resize that would leave the grid or
 * overlap another tile is ignored. It exists so the whole flow can be tested
 * in one place: pick up, move or resize, drop or cancel, drop animation.
 */

const COLUMNS = 3;
const ROWS = 2;

interface Placement {
  col: number;
  row: number;
  width: number;
  height: number;
}

type Layout = Record<string, Placement>;

const initialLayout: Layout = {
  a: { col: 1, row: 1, width: 1, height: 1 },
  b: { col: 2, row: 1, width: 1, height: 1 },
};

const titlesFor = (rtl: boolean): Record<string, string> =>
  rtl ? { a: 'الكتلة أ', b: 'الكتلة ب' } : { a: 'Block A', b: 'Block B' };

// Names of the per-tile controls, in the language the story renders.
const names = (rtl: boolean) => {
  const [a, b] = [titlesFor(rtl).a, titlesFor(rtl).b];
  const prefix = rtl
    ? { move: 'نقل', resize: 'تغيير حجم', remove: 'إزالة', actions: 'إجراءات' }
    : { move: 'Move', resize: 'Resize', remove: 'Remove', actions: '' };
  return {
    a,
    b,
    moveA: `${prefix.move} ${a}`,
    resizeA: `${prefix.resize} ${a}`,
    removeB: `${prefix.remove} ${b}`,
    arrows: rtl ? labelsAr : labels,
  };
};

const overlaps = (x: Placement, y: Placement) =>
  x.col < y.col + y.width &&
  y.col < x.col + x.width &&
  x.row < y.row + y.height &&
  y.row < x.row + x.height;

const fits = (next: Placement, layout: Layout, id: string) =>
  next.col >= 1 &&
  next.row >= 1 &&
  next.width >= 1 &&
  next.height >= 1 &&
  next.col + next.width - 1 <= COLUMNS &&
  next.row + next.height - 1 <= ROWS &&
  !Object.entries(layout).some(
    ([otherId, other]) => otherId !== id && overlaps(next, other),
  );

// Returns the layout unchanged when the placement is not allowed.
const place = (layout: Layout, id: string, next: Placement): Layout =>
  fits(next, layout, id) ? { ...layout, [id]: next } : layout;

const tileLabels = (title: string, rtl: boolean) => {
  const base = rtl ? labelsAr : labels;
  return rtl
    ? {
        ...base,
        move: `نقل ${title}`,
        resize: `تغيير حجم ${title}`,
        remove: `إزالة ${title}`,
        actions: `إجراءات ${title}`,
      }
    : {
        ...base,
        move: `Move ${title}`,
        resize: `Resize ${title}`,
        remove: `Remove ${title}`,
        actions: `${title} actions`,
      };
};

interface Drag {
  id: string;
  mode: BoardTileInteraction;
  origin: Placement;
  // Cell offset between the press and the tile origin, so the tile does not
  // jump to put its top-left corner under the pointer.
  grabCol: number;
  grabRow: number;
}

const GridHost = ({ rtl = false }: { rtl?: boolean }) => {
  const titles = titlesFor(rtl);
  const gridRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<Layout>(initialLayout);
  const [active, setActive] = useState<{
    id: string;
    mode: BoardTileInteraction;
    origin: Placement;
  } | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [dropped, setDropped] = useState<{
    id: string;
    mode: BoardTileInteraction;
  } | null>(null);
  const [log, setLog] = useState('idle');
  const [status, setStatus] = useState('');

  const cellAt = (x: number, y: number) => {
    const box = gridRef.current!.getBoundingClientRect();
    const clamp = (value: number, max: number) =>
      Math.min(Math.max(value, 1), max);
    return {
      // In RTL the first column is on the right, so count from that edge.
      col: rtl
        ? clamp(
            COLUMNS - Math.floor(((x - box.left) / box.width) * COLUMNS),
            COLUMNS,
          )
        : clamp(
            Math.floor(((x - box.left) / box.width) * COLUMNS) + 1,
            COLUMNS,
          ),
      row: clamp(Math.floor(((y - box.top) / box.height) * ROWS) + 1, ROWS),
    };
  };

  const describe = (id: string, next: Placement) =>
    `${titles[id]} (${next.col}, ${next.row}, ${next.width}×${next.height})`;

  // A pointer drag, from the first move past the threshold to release.
  // Listeners are on window because the pointer leaves the tile while dragging.
  useEffect(() => {
    if (!drag) return undefined;
    const move = (event: PointerEvent) => {
      const cell = cellAt(event.clientX, event.clientY);
      setLayout((current) =>
        place(
          current,
          drag.id,
          drag.mode === 'move'
            ? {
                ...drag.origin,
                col: cell.col - drag.grabCol,
                row: cell.row - drag.grabRow,
              }
            : {
                ...drag.origin,
                width: cell.col - drag.origin.col + 1,
                height: cell.row - drag.origin.row + 1,
              },
        ),
      );
    };
    const up = () => {
      setDrag(null);
      setDropped({ id: drag.id, mode: drag.mode });
      setLog(`drop ${drag.mode}`);
    };
    const cancel = () => {
      setLayout((current) => ({ ...current, [drag.id]: drag.origin }));
      setDrag(null);
      setLog(`cancel ${drag.mode}`);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
    };
    // cellAt only reads the grid ref and the fixed rtl prop, so it is stable for the drag.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag]);

  return (
    <>
      <div
        ref={gridRef}
        dir={rtl ? 'rtl' : undefined}
        lang={rtl ? 'ar' : undefined}
        style={{
          display: 'grid',
          // Shrink to the tracks so cellAt can divide the box evenly.
          inlineSize: 'max-content',
          gridTemplateColumns: `repeat(${COLUMNS}, 16rem)`,
          gridTemplateRows: `repeat(${ROWS}, 10rem)`,
        }}
      >
        {Array.from({ length: COLUMNS * ROWS }, (_, index) => {
          const col = (index % COLUMNS) + 1;
          const row = Math.floor(index / COLUMNS) + 1;
          return (
            <div
              key={`slot-${col}-${row}`}
              data-testid={`slot-${col}-${row}`}
              aria-hidden="true"
              style={{
                gridColumn: col,
                gridRow: row,
                border: '1px dashed var(--mds-border-default)',
              }}
            />
          );
        })}
        {Object.entries(layout).map(([id, placement]) => (
          <div
            key={id}
            data-testid={`cell-${id}`}
            data-col={placement.col}
            data-row={placement.row}
            data-width={placement.width}
            data-height={placement.height}
            style={{
              gridColumn: `${placement.col} / span ${placement.width}`,
              gridRow: `${placement.row} / span ${placement.height}`,
              display: 'flex',
              flexDirection: 'column',
              minBlockSize: 0,
              padding: 'var(--mds-spacing-xs)',
            }}
          >
            <BoardTile
              title={titles[id]}
              labels={tileLabels(titles[id], rtl)}
              content={rtl ? contentAr : content}
              editing
              actions={rtl ? actionsAr : actions}
              onRemove={() => undefined}
              // A drag wins over a pickup, which wins over a drop. A drag never
              // sets `active`, so it shows no arrows.
              interaction={
                drag?.id === id
                  ? { mode: drag.mode, phase: 'dragging' }
                  : active?.id === id
                    ? { mode: active.mode, phase: 'picked' }
                    : dropped?.id === id
                      ? { mode: dropped.mode, phase: 'dropped' }
                      : null
              }
              statusMessage={active?.id === id ? status : undefined}
              onInteraction={(event) => {
                switch (event.type) {
                  case 'activate':
                    // A drop that is still set is stale from here on. Left
                    // set, it would play again when this pickup is cancelled.
                    setDropped(null);
                    setActive({ id, mode: event.mode, origin: placement });
                    setLog(`activate ${event.mode}`);
                    break;
                  case 'direction': {
                    const {
                      mode,
                      horizontal: screenHorizontal,
                      vertical,
                    } = event;
                    // Arrows are screen sides. In RTL, screen left is a higher column.
                    const horizontal = rtl
                      ? -screenHorizontal
                      : screenHorizontal;
                    const next =
                      mode === 'move'
                        ? {
                            ...placement,
                            col: placement.col + horizontal,
                            row: placement.row + vertical,
                          }
                        : {
                            ...placement,
                            width: placement.width + horizontal,
                            height: placement.height + vertical,
                          };
                    const updated = place(layout, id, next);
                    setLayout(updated);
                    setStatus(
                      updated === layout
                        ? `${titles[id]} ${rtl ? 'لا يمكن نقله إلى هناك' : 'cannot go there'}`
                        : describe(id, next),
                    );
                    setLog(`direction ${mode} ${screenHorizontal} ${vertical}`);
                    break;
                  }
                  case 'commit':
                    // Also arrives with source `blur` when focus leaves the
                    // handle, for example pressing the other handle. That is a
                    // drop, not a cancel. `active` is cleared at once, before
                    // anything slow, so the `dragstart` that follows is accepted.
                    // The layout is already where the arrows or the drag put it
                    // (applied as each step happened), so nothing snaps back. A
                    // host that saves does that here, after clearing, and
                    // reverts the layout if the save fails.
                    setActive(null);
                    setDropped({ id, mode: event.mode });
                    setLog(`commit ${event.mode}`);
                    break;
                  case 'cancel':
                    if (active) {
                      setLayout((current) => ({
                        ...current,
                        [id]: active.origin,
                      }));
                    }
                    setActive(null);
                    setLog(`cancel ${event.mode}`);
                    break;
                  case 'dragstart': {
                    // One case starts every drag: the handles and the header.
                    // Clear the previous drop for the same reason as above.
                    setDropped(null);
                    const cell = cellAt(
                      event.event.clientX,
                      event.event.clientY,
                    );
                    setDrag({
                      id,
                      mode: event.mode,
                      origin: placement,
                      grabCol: cell.col - placement.col,
                      grabRow: cell.row - placement.row,
                    });
                    setLog(`drag ${event.mode}`);
                    break;
                  }
                }
              }}
            />
          </div>
        ))}
      </div>
      <p className="visually-hidden" data-testid="grid-log">
        {log}
      </p>
    </>
  );
};

const meta = {
  title: 'Components/BoardTile/Drag and drop',
  component: BoardTile,
  parameters: {
    layout: 'padded',
    // Interaction tests. The visual states are covered by the other stories.
    chromatic: { disableSnapshot: true },
  },
  tags: ['test', 'beta'],
  render: () => <GridHost />,
} satisfies Meta<typeof BoardTile>;

export default meta;
type Story = StoryObj<typeof meta>;

// `nudge` gives a second move to the same cell. The move that crosses the
// 4px threshold starts the drag, and the host only listens from the render
// after that, so the next move is the first one it sees.
const centre = (element: Element, nudge = 0) => {
  const box = element.getBoundingClientRect();
  const x = box.left + box.width / 2 + nudge;
  const y = box.top + box.height / 2 + nudge;
  return { x, y, clientX: x, clientY: y };
};

const expectPlacement = async (
  cell: HTMLElement,
  col: number,
  row: number,
  width = 1,
  height = 1,
) => {
  await expect(cell).toHaveAttribute('data-col', String(col));
  await expect(cell).toHaveAttribute('data-row', String(row));
  await expect(cell).toHaveAttribute('data-width', String(width));
  await expect(cell).toHaveAttribute('data-height', String(height));
};

// The tile ends the drop animation on its own; the host leaves `dropped` set.
// 4s is well over the longest outline animation (0.85s, board-tile.css).
const expectDropSettled = (tile: HTMLElement) =>
  waitFor(() => expect(tile).not.toHaveClass('mds-board-tile--dropped'), {
    timeout: 4000,
  });

type Play = NonNullable<Story['play']>;
type User = Parameters<Play>[0]['userEvent'];

const slotIn =
  (canvas: Parameters<Play>[0]['canvas']) => (col: number, row: number) =>
    canvas.getByTestId(`slot-${col}-${row}`);

// Presses a grip and moves to a cell, leaving the button held. The second move
// is the first one the host sees, so the tile has followed by the time this returns.
const startDrag = async (user: User, grip: Element, target: Element) => {
  await user.pointer([
    { keys: '[MouseLeft>]', target: grip, coords: centre(grip) },
    { target, coords: centre(target) },
  ]);
  await user.pointer({ target, coords: centre(target, 2) });
};

const dragTo = (user: User, target: Element) =>
  user.pointer({ target, coords: centre(target) });

const release = (user: User, target: Element) =>
  user.pointer({ keys: '[/MouseLeft]', target });

// Both handles and the header go through the one DragHandle, so one story runs
// them in turn on the same grid. Positions carry over from step to step.
const pointerPlay =
  (rtl: boolean): Play =>
  async ({ canvas, userEvent }) => {
    const text = names(rtl);
    const cellA = canvas.getByTestId('cell-a');
    const cellB = canvas.getByTestId('cell-b');
    const tileA = canvas.getByRole('region', { name: text.a });
    const tileB = canvas.getByRole('region', { name: text.b });
    const move = canvas.getByRole('button', { name: text.moveA });
    const resize = canvas.getByRole('button', { name: text.resizeA });
    const title = canvas.getByRole('heading', { name: text.b });
    const remove = canvas.getByRole('button', { name: text.removeB });
    const log = canvas.getByTestId('grid-log');
    const slot = slotIn(canvas);

    // Resize with the grip. Block B is on 2,1, so A cannot grow across it.
    // Growing down is free.
    await startDrag(userEvent, resize, slot(2, 2));
    await expect(log).toHaveTextContent('drag resize');
    await expectPlacement(cellA, 1, 1);
    await dragTo(userEvent, slot(1, 2));
    await waitFor(() => expectPlacement(cellA, 1, 1, 1, 2));
    await release(userEvent, slot(1, 2));
    await expect(log).toHaveTextContent('drop resize');
    await expectDropSettled(tileA);
    await expectPlacement(cellA, 1, 1, 1, 2);

    // Shrink it back by dragging the grip, now on the bottom edge, up.
    await startDrag(userEvent, resize, slot(1, 1));
    await waitFor(() => expectPlacement(cellA, 1, 1));
    await release(userEvent, slot(1, 1));
    await expectDropSettled(tileA);
    await expectPlacement(cellA, 1, 1);

    // Move with the handle. The tile follows the pointer and no arrows show.
    await startDrag(userEvent, move, slot(1, 2));
    await expect(log).toHaveTextContent('drag move');
    await waitFor(() => expectPlacement(cellA, 1, 2));
    await expect(tileA).toHaveClass('mds-board-tile--dragging');
    await expect(
      canvas.queryByRole('button', { name: text.arrows.up }),
    ).not.toBeInTheDocument();
    // Block B is on 2,1, so a move onto it leaves A where it was.
    await dragTo(userEvent, slot(2, 1));
    await expectPlacement(cellA, 1, 2);
    await dragTo(userEvent, slot(3, 2));
    await waitFor(() => expectPlacement(cellA, 3, 2));
    await release(userEvent, slot(3, 2));
    await expect(log).toHaveTextContent('drop move');
    await expect(tileA).not.toHaveClass('mds-board-tile--dragging');
    await expect(tileA).toHaveClass('mds-board-tile--dropped');
    await expectDropSettled(tileA);
    await expectPlacement(cellA, 3, 2);

    // Move with the header. A press on Remove travels past the threshold but is
    // not a drag.
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target: remove, coords: centre(remove) },
      { target: slot(3, 1), coords: centre(slot(3, 1)) },
      { keys: '[/MouseLeft]', target: slot(3, 1) },
    ]);
    await expect(tileB).not.toHaveClass('mds-board-tile--dragging');
    await expectPlacement(cellB, 2, 1);
    await startDrag(userEvent, title, slot(3, 1));
    await expect(log).toHaveTextContent('drag move');
    await waitFor(() => expectPlacement(cellB, 3, 1));
    await release(userEvent, slot(3, 1));
    await expect(log).toHaveTextContent('drop move');
    await expect(tileB).toHaveClass('mds-board-tile--dropped');
    await expectDropSettled(tileB);
    await expectPlacement(cellB, 3, 1);

    // A cancelled pointer, such as a touch taken over by a scroll, puts the tile
    // back and leaves nothing listening.
    await startDrag(userEvent, move, slot(1, 2));
    await waitFor(() => expectPlacement(cellA, 1, 2));
    // user-event has no pointercancel, so dispatch it as the browser would.
    window.dispatchEvent(new PointerEvent('pointercancel'));
    await waitFor(() => expectPlacement(cellA, 3, 2));
    await expect(log).toHaveTextContent('cancel move');
    await expect(tileA).not.toHaveClass('mds-board-tile--dragging');
    await expect(tileA).not.toHaveClass('mds-board-tile--dropped');
    await release(userEvent, slot(1, 2));
    // A stale listener would move the tile on this next move, with no press.
    await dragTo(userEvent, slot(2, 2));
    await expectPlacement(cellA, 3, 2);
    // The next drag works.
    await startDrag(userEvent, move, slot(1, 1));
    await waitFor(() => expectPlacement(cellA, 1, 1));
    await release(userEvent, slot(1, 1));
    await expect(log).toHaveTextContent('drop move');
    await expectDropSettled(tileA);
    await expectPlacement(cellA, 1, 1);
  };

const pointerDescription =
  'Drag the resize grip, the move handle and the title to change the layout. The tile follows the pointer and snaps to the cell. A move or resize onto an occupied cell or off the grid is ignored. A press on Remove is not a drag. A cancelled pointer puts the tile back.';

export const Pointer: Story = {
  name: 'Pointer drag, drop and resize',
  parameters: { docs: { description: { story: pointerDescription } } },
  play: pointerPlay(false),
};

export const PointerRTL: Story = {
  name: 'Pointer drag, drop and resize, RTL',
  parameters: {
    docs: {
      canvas: { sourceState: 'none' as const },
      description: {
        story:
          'The same flow with the grid mirrored. Column 1 is on the right.',
      },
    },
  },
  render: () => <GridHost rtl />,
  play: pointerPlay(true),
};

const keyboardDescription =
  "Tab focuses a handle. Enter or Space picks it up and shows that handle's arrows, the same as a click. Arrow keys move or resize, Enter or Space drops, and Escape cancels and puts the tile back.";

const keyboardPlay =
  (rtl: boolean): Play =>
  async ({ canvas, userEvent }) => {
    const text = names(rtl);
    const cellA = canvas.getByTestId('cell-a');
    const tileA = canvas.getByRole('region', { name: text.a });
    const log = canvas.getByTestId('grid-log');
    const move = canvas.getByRole('button', { name: text.moveA });
    const resize = canvas.getByRole('button', { name: text.resizeA });
    // Towards the higher columns. Arrows are screen sides, so RTL flips them.
    const forward = rtl ? '{ArrowLeft}' : '{ArrowRight}';

    // Pick up, move down, then Escape puts the tile back.
    await userEvent.tab();
    await expect(move).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(log).toHaveTextContent('activate move');
    await expect(
      canvas.getByRole('button', { name: text.arrows.up }),
    ).toBeVisible();
    await userEvent.keyboard('{ArrowDown}');
    await expect(log).toHaveTextContent('direction move 0 1');
    await expectPlacement(cellA, 1, 2);
    await expect(within(tileA).getByRole('status')).toHaveTextContent(
      `${text.a} (1, 2, 1×1)`,
    );
    await userEvent.keyboard('{Escape}');
    await expect(log).toHaveTextContent('cancel move');
    await expectPlacement(cellA, 1, 1);
    await expect(
      canvas.queryByRole('button', { name: text.arrows.up }),
    ).not.toBeInTheDocument();

    // Pick up again, move into Block B (refused), then down and drop.
    await userEvent.keyboard(' ');
    await expect(log).toHaveTextContent('activate move');
    await userEvent.keyboard(forward);
    await expectPlacement(cellA, 1, 1);
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard(' ');
    await expect(log).toHaveTextContent('commit move');
    await expect(tileA).toHaveClass('mds-board-tile--dropped');
    await expectPlacement(cellA, 1, 2);
    await expectDropSettled(tileA);

    // Resize from the second handle. Tab would pass Remove and the actions
    // menu first, so focus it directly. The handle keydown is what is under test.
    resize.focus();
    await expect(resize).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(log).toHaveTextContent('activate resize');
    // Row 2 is the last row, so growing down is refused. Growing along the row is free.
    await userEvent.keyboard('{ArrowDown}');
    await expectPlacement(cellA, 1, 2);
    await userEvent.keyboard(forward);
    await expectPlacement(cellA, 1, 2, 2, 1);
    await userEvent.keyboard(' ');
    await expect(log).toHaveTextContent('commit resize');
    await expectDropSettled(tileA);
    await expectPlacement(cellA, 1, 2, 2, 1);

    // A cancelled pickup must not replay the drop that came before it. The
    // host clears `dropped` when a pickup starts; left set, it would play again.
    await userEvent.keyboard('{Enter}');
    await expect(log).toHaveTextContent('activate resize');
    await userEvent.keyboard('{Escape}');
    await expect(log).toHaveTextContent('cancel resize');
    await expect(tileA).not.toHaveClass('mds-board-tile--dropped');
    await expect(tileA).not.toHaveAttribute('data-phase');
  };

export const Keyboard: Story = {
  name: 'Keyboard move and resize',
  parameters: { docs: { description: { story: keyboardDescription } } },
  play: keyboardPlay(false),
};

export const KeyboardRTL: Story = {
  name: 'Keyboard move and resize, RTL',
  parameters: {
    docs: {
      canvas: { sourceState: 'none' as const },
      description: {
        story:
          'The same keys with the grid mirrored. Arrow keys are screen sides, so the left arrow moves towards higher columns.',
      },
    },
  },
  render: () => <GridHost rtl />,
  play: keyboardPlay(true),
};
