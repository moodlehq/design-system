import type { Decorator, Meta, StoryObj } from '@storybook/react-vite';
import { useState, type ComponentProps } from 'react';
import { expect, fn, screen, waitFor, within } from 'storybook/test';
import { Button } from '../button/index.js';
import { BoardTile } from './BoardTile.js';
import {
  actions,
  actionsAr,
  content,
  contentAr,
  editingArgs,
  frameStyle,
  labels,
  labelsAr,
  titleAr,
} from './story-fixtures.js';

const borderColor = async (
  tile: HTMLElement,
  token: '--mds-border-default' | '--mds-border-interactive-primary-hover',
) => {
  const probe = document.createElement('div');
  probe.style.borderTop = `1px solid var(${token})`;
  document.body.appendChild(probe);
  const expected = getComputedStyle(probe).borderTopColor;
  probe.remove();
  return {
    actual: getComputedStyle(tile).borderTopColor,
    outline: getComputedStyle(tile).outlineColor,
    expected,
  };
};

const storyDocs = (story: string) => ({ docs: { description: { story } } });

type StoryFn = Parameters<Decorator>[0];

/**
 * Holds `interaction` the way a dashboard does: picked up on activate, cleared
 * on drop or cancel. It lives in a decorator, not the render function, so the
 * code example is just the BoardTile. The events still reach the caller, so
 * Actions keep logging.
 */
const HoldsInteraction = ({
  Story,
  args,
}: {
  Story: StoryFn;
  args: ComponentProps<typeof BoardTile>;
}) => {
  const [interaction, setInteraction] = useState(args.interaction ?? null);
  // Follow the Controls panel. A pickup wins until the next control change.
  // Adjusting during render avoids an effect and an extra render.
  const [seen, setSeen] = useState(args.interaction);
  if (seen !== args.interaction) {
    setSeen(args.interaction);
    setInteraction(args.interaction ?? null);
  }
  return (
    <Story
      args={{
        ...args,
        interaction,
        onInteraction: (event) => {
          if (event.type === 'activate') {
            setInteraction({ mode: event.mode, phase: 'picked' });
          }
          if (event.type === 'commit' || event.type === 'cancel') {
            setInteraction(null);
          }
          args.onInteraction?.(event);
        },
      }}
    />
  );
};

// One object per option, so the Controls select hands the tile a stable value.
const interactionOptions = {
  None: null,
  'Move, picked up': { mode: 'move', phase: 'picked' },
  'Move, dragging': { mode: 'move', phase: 'dragging' },
  'Move, dropped': { mode: 'move', phase: 'dropped' },
  'Resize, picked up': { mode: 'resize', phase: 'picked' },
  'Resize, dragging': { mode: 'resize', phase: 'dragging' },
  'Resize, dropped': { mode: 'resize', phase: 'dropped' },
} as const;

const meta = {
  title: 'Components/BoardTile',
  component: BoardTile,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'The frame for one block on the Flexible dashboard. It shows the block title and content, and in edit mode the move and resize handles, a remove button and an actions menu. BoardTile only reports what people do. The dashboard owns the grid, the drag position and the `interaction` state. After a drop the tile moves into place and an outline animation fades. With reduced motion the tile still moves and the outline is not shown.',
      },
    },
  },
  tags: ['autodocs', 'test', 'stable'],
  decorators: [
    // The tile fills its container, so args-driven stories get a fixed frame.
    // It is a decorator so the code example shows only the BoardTile. Stories
    // that lay out several tiles opt out with `parameters.frame: false`.
    (Story, { parameters }) =>
      parameters.frame === false ? (
        <Story />
      ) : (
        <div style={frameStyle}>
          <Story />
        </div>
      ),
    // Stories that lay out their own tiles do not use args, so they skip it.
    (Story, { parameters, args }) =>
      parameters.frame === false ? (
        <Story />
      ) : (
        <HoldsInteraction Story={Story} args={args} />
      ),
  ],
  argTypes: {
    title: {
      control: { type: 'text' },
      description:
        'Block name. Shown in the header and used as the accessible name of the tile.',
      table: {
        category: 'Content',
        type: { summary: 'string' },
      },
    },
    content: {
      control: false,
      description: 'The block. The tile does not restyle it.',
      table: {
        category: 'Content',
        type: { summary: 'ReactNode' },
      },
    },
    actions: {
      control: false,
      if: { arg: 'editing', truthy: true },
      description:
        'Block actions in the actions menu, not including remove. Omit or pass an empty array to hide the menu. An action can carry `data-*` attributes through `attributes`, for hooks the host reads from the clicked item.',
      table: {
        category: 'Content',
        type: { summary: 'BoardTileAction[]' },
      },
    },
    editing: {
      control: { type: 'boolean' },
      description:
        'Edit mode. Shows the move handle, resize handle, remove button and actions menu.',
      table: {
        category: 'State',
        type: { summary: 'boolean' },
        defaultValue: { summary: 'false' },
      },
    },
    hidden: {
      control: { type: 'boolean' },
      description:
        'The block is hidden from students. Dashed border and a badge. Needs `labels.hidden`.',
      table: {
        category: 'State',
        type: { summary: 'boolean' },
        defaultValue: { summary: 'false' },
      },
    },
    interaction: {
      control: { type: 'select' },
      options: Object.keys(interactionOptions),
      mapping: interactionOptions,
      if: { arg: 'editing', truthy: true },
      description:
        'What the tile is doing, for one handle: `picked` (a click, Enter or Space pickup: Figma Active with the direction buttons), `dragging` (a pointer drag: Figma Active without them, with the grabbing cursor) or `dropped` (the move into place and the outline, played once and ended by the tile, except with reduced motion where nothing plays). Omit at rest. Set `dropped` after a drop and leave it, there is no event to wait for. Clear it when the tile is picked up or dragged again, or the drop plays again when that is cancelled. Clear the others on a cancel. `key` plays another drop while `dropped` is already set: equal keys never replay, a change of `mode` does, `undefined` and an empty string are the same and `0` is an ordinary value. The root carries `data-phase` with the phase, which tests can wait on, also under reduced motion.',
      table: {
        category: 'State',
        type: {
          summary:
            "{ mode: 'move' | 'resize'; phase: 'picked' | 'dragging' | 'dropped'; key?: string | number } | null",
        },
      },
    },
    onInteraction: {
      control: false,
      if: { arg: 'editing', truthy: true },
      description:
        'Everything the tile does, as one event: `activate` (picked up without a drag), `commit` (dropped), `cancel` (Escape), `direction` (arrow key or direction button), and `dragstart` (a press moved at least 4px). Switch on `event.type`. `source` says how it happened: `keyboard`, `pointer`, `assistive`, `blur`, `button`, or for a drag `handle` or `header`. Focus leaving a picked-up handle is a drop by design: it arrives as `commit` with source `blur`, not as `cancel`. Clear `interaction` and apply the new layout straight away, save afterwards, and revert if the save fails; otherwise the tile snaps back during the save. Pressing the other handle or the header while a handle is picked up reports that `commit` first, then the `dragstart`, which is held until `interaction` is no longer `picked`. `dragstart` is sent for every pointer type (`event.pointerType`); a touch swipe on a handle can be taken as a scroll, so the host decides about touch.',
      table: {
        category: 'Behaviour',
        type: { summary: '(event: BoardTileEvent) => void' },
      },
    },
    onRemove: {
      control: false,
      if: { arg: 'editing', truthy: true },
      description: 'Shows the remove button. Called when it is pressed.',
      table: {
        category: 'Behaviour',
        type: { summary: '() => void' },
      },
    },
    'aria-label': {
      control: { type: 'text' },
      description:
        'Accessible name of the tile when it should differ from `title`. Without it the tile is named by its heading. Caller-supplied translated string.',
      table: {
        category: 'Accessibility',
        type: { summary: 'string' },
      },
    },
    labels: {
      control: false,
      description:
        'Translated strings for the handles, direction buttons, remove button, actions menu and hidden badge. Moodle supplies the copy.',
      table: {
        category: 'Accessibility',
        type: { summary: 'BoardTileLabels' },
      },
    },
    statusMessage: {
      control: { type: 'text' },
      description:
        'Text announced politely while a tile is moved or resized. Moodle supplies the wording.',
      table: {
        category: 'Accessibility',
        type: { summary: 'string' },
      },
    },
    children: { control: false, table: { disable: true } },
  },
  args: {
    title: 'Block title',
    labels,
    content,
    editing: false,
    hidden: false,
    // Logged in the Actions panel, so the playground shows each event.
    onInteraction: fn(),
  },
} satisfies Meta<typeof BoardTile>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: editingArgs,
  parameters: storyDocs(
    'A tile in edit mode: move handle, remove, actions menu and resize handle. Clicking a handle picks it up.',
  ),
  play: async ({ canvas }) => {
    const tile = canvas.getByRole('region', { name: 'Block title' });
    const border = await borderColor(tile, '--mds-border-default');
    await expect(border.actual).toBe(border.expected);
    await expect(border.outline).toBe('rgba(0, 0, 0, 0)');
  },
};

const cellStyle = {
  display: 'flex',
  flexDirection: 'column' as const,
  gap: 'var(--mds-spacing-xs)',
  padding: 'var(--mds-spacing-xl)',
};

const tileStates = [
  { key: 'view', label: 'View', props: { editing: false } },
  { key: 'edit', label: 'Edit', props: { editing: true } },
  {
    key: 'edit-hover',
    label: 'Edit hover',
    // The pseudo-states addon also adds this class. Setting it here keeps the
    // hover border visible when that rewrite does not run.
    props: { editing: true, className: 'pseudo-hover' },
    state: 'tile-hover',
  },
  {
    key: 'active',
    label: 'Active',
    props: {
      editing: true,
      interaction: { mode: 'move' as const, phase: 'dragging' as const },
    },
  },
  { key: 'hidden', label: 'Hidden', props: { editing: true, hidden: true } },
];

// Reduced motion has no story: it is a system setting, not a prop, and the unit
// tests cover it.
const droppedArgs = {
  ...editingArgs,
  interaction: { mode: 'move' as const, phase: 'dropped' as const },
};

/**
 * The drop plays once on load, which is over before a reader scrolls to it on
 * the Docs page. The button changes `interaction.key`, which plays it again.
 * It is a decorator so the code example stays just the BoardTile, and it draws
 * its own frame (see `parameters.frame`).
 */
const ReplayDrop: Decorator = (Story, { args }) => {
  const [replays, setReplays] = useState(0);
  return (
    <div style={{ display: 'grid', gap: 'var(--mds-spacing-md)' }}>
      <div>
        <Button
          label="Replay drop"
          variant="outline-secondary"
          onClick={() => setReplays((count) => count + 1)}
        />
      </div>
      <div style={frameStyle}>
        <Story
          args={{
            ...args,
            interaction: {
              mode: 'move',
              phase: 'dropped',
              key: replays,
            },
          }}
        />
      </div>
    </div>
  );
};

export const AfterDrop: Story = {
  name: 'After drop',
  args: droppedArgs,
  decorators: [ReplayDrop],
  parameters: {
    frame: false,
    chromatic: { disableSnapshot: true },
    docs: {
      description: {
        story:
          'After a drop, the tile moves into place and an outline animation fades. It plays once when the story loads. Select Replay drop to play it again. With reduced motion set in the system nothing plays and the tile stays where it is.',
      },
    },
  },
};

export const AfterDropVisualTest: Story = {
  name: 'After drop (visual test)',
  tags: ['!dev', '!autodocs'],
  args: {
    ...droppedArgs,
    className: 'mds-board-tile--drop-frame',
  },
  parameters: {
    controls: { disable: true },
    chromatic: { pauseAnimationAtEnd: true },
    docs: {
      canvas: { sourceState: 'none' as const },
      description: {
        story:
          'A still frame of the outline animation, for visual regression only. Hidden from the sidebar.',
      },
    },
  },
};

export const RightToLeft: Story = {
  name: 'RTL',
  args: {
    ...editingArgs,
    title: titleAr,
    labels: labelsAr,
    content: contentAr,
    actions: actionsAr,
  },
  decorators: [
    (Story) => (
      <div dir="rtl" lang="ar">
        <Story />
      </div>
    ),
  ],
  parameters: {
    controls: { disable: true },
    docs: {
      canvas: { sourceState: 'none' as const },
      description: {
        story:
          'Edit mode mirrored. The handles, actions and resize grip sit on the mirrored sides.',
      },
    },
  },
};

const longTitle =
  'A very long block title that has to truncate before it pushes the header controls out of the tile';

const tallContent = (
  <div style={{ blockSize: '30rem' }}>Block content taller than the tile.</div>
);

const smallFrame = { inlineSize: '20rem', blockSize: '12rem' };

const edgeCases: Array<{
  key: string;
  label: string;
  rtl?: boolean;
  // Distinct names, so the tiles are distinct landmarks (axe landmark-unique).
  titleRtl?: string;
  props: Partial<ComponentProps<typeof BoardTile>>;
}> = [
  {
    key: 'hidden-active',
    label: 'Hidden and Active',
    props: {
      editing: true,
      hidden: true,
      interaction: { mode: 'move' as const, phase: 'dragging' as const },
    },
  },
  {
    key: 'long-title',
    label: longTitle,
    props: { editing: true, hidden: true },
  },
  {
    key: 'tall-content',
    label: 'Content taller than the tile',
    props: { editing: true, content: tallContent },
  },
  {
    key: 'rtl-view',
    label: 'RTL View',
    rtl: true,
    titleRtl: `${titleAr}، عرض`,
    props: {},
  },
  {
    key: 'rtl-hidden',
    label: 'RTL Hidden',
    rtl: true,
    titleRtl: `${titleAr}، مخفية`,
    props: { editing: true, hidden: true },
  },
  {
    key: 'rtl-active',
    label: 'RTL Active',
    rtl: true,
    titleRtl: `${titleAr}، نشطة`,
    props: {
      editing: true,
      interaction: { mode: 'resize' as const, phase: 'dragging' as const },
    },
  },
];

export const EdgeCases: Story = {
  name: 'Edge cases',
  parameters: {
    frame: false,
    controls: { disable: true },
    docs: {
      canvas: { sourceState: 'none' as const },
      description: {
        story:
          'Combinations the other stories do not show: Hidden with Active, a long title, content taller than the tile, and RTL for View, Hidden and Active.',
      },
    },
  },
  play: async ({ canvas }) => {
    const longTile = canvas.getByRole('region', { name: longTitle });
    // The title truncates inside the header instead of growing the tile.
    await expect(longTile.scrollWidth).toBeLessThanOrEqual(
      longTile.clientWidth,
    );
    await expect(
      within(longTile).getByRole('button', { name: labels.remove }),
    ).toBeVisible();
  },
  render: () => (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 'var(--mds-spacing-lg)',
      }}
    >
      {edgeCases.map(({ key, label, rtl, titleRtl, props }) => (
        <div key={key} style={cellStyle}>
          <span>{label}</span>
          <div
            dir={rtl ? 'rtl' : undefined}
            lang={rtl ? 'ar' : undefined}
            style={smallFrame}
          >
            <BoardTile
              title={rtl ? (titleRtl ?? titleAr) : label}
              labels={rtl ? labelsAr : labels}
              content={rtl ? contentAr : content}
              onRemove={() => undefined}
              actions={rtl ? actionsAr : actions}
              {...props}
            />
          </div>
        </div>
      ))}
    </div>
  ),
};

const menuActions = [
  { id: 'configure', label: 'Configure block' },
  { id: 'open', label: 'Open in new page', href: '#open' },
  {
    id: 'hide',
    label: 'Hide block',
    icon: <i className="fa-solid fa-eye-slash" aria-hidden="true" />,
  },
  { id: 'delete', label: 'Delete block', variant: 'danger' as const },
];

export const BlockActions: Story = {
  name: 'Block actions',
  args: { ...editingArgs, actions: menuActions },
  parameters: {
    docs: {
      description: {
        story:
          'The actions menu holds links, items with an icon, and a danger item. Remove is a separate button. Select the actions button to open the menu.',
      },
    },
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: labels.actions }));
    // The menu renders in a portal outside the canvas, so it is queried on screen.
    await expect(
      await screen.findByRole('menuitem', { name: 'Configure block' }),
    ).toBeVisible();
    await expect(
      screen.getByRole('menuitem', { name: 'Open in new page' }),
    ).toHaveAttribute('href', '#open');
    await expect(
      screen.getByRole('menuitem', { name: 'Delete block' }),
    ).toBeVisible();
  },
};

type HandleMode = 'move' | 'resize';

// Picks up each handle in turn, so both are covered in one story. A second click
// drops a pickup, and focus leaving the handle drops it too, so only the last
// pickup is still open for the snapshot. The two stories end on different handles.
const pickedUp = (
  order: HandleMode[],
  rtl: boolean,
  description: string,
): Story => ({
  name: rtl ? 'Picked up, RTL' : 'Picked up',
  // Set in args, not only by the play function, because the Docs page does not
  // run play functions. The play ends on this same handle.
  args: rtl
    ? {
        ...editingArgs,
        title: titleAr,
        labels: labelsAr,
        content: contentAr,
        actions: actionsAr,
        interaction: { mode: order[order.length - 1], phase: 'picked' },
      }
    : {
        ...editingArgs,
        interaction: { mode: order[order.length - 1], phase: 'picked' },
      },
  parameters: {
    controls: { disable: true },
    docs: {
      canvas: { sourceState: 'none' as const },
      description: { story: description },
    },
  },
  decorators: rtl
    ? [
        (Story) => (
          <div dir="rtl" lang="ar">
            <Story />
          </div>
        ),
      ]
    : [],
  play: async ({ canvas, userEvent }) => {
    const copy = rtl ? labelsAr : labels;
    const arrow = (name: string) => canvas.getByRole('button', { name });
    for (const [index, mode] of order.entries()) {
      const handle = canvas.getByRole('button', { name: copy[mode] });
      const other = canvas.getByRole('button', {
        name: copy[mode === 'move' ? 'resize' : 'move'],
      });
      await userEvent.click(handle);
      await expect(handle).toHaveAttribute('aria-pressed', 'true');
      await expect(other).toHaveAttribute('aria-pressed', 'false');
      await expect(arrow(copy.up)).toBeVisible();
      await expect(arrow(copy.down)).toBeVisible();
      // Left and right are screen sides, so Left stays left in RTL.
      const left = arrow(copy.left).getBoundingClientRect();
      const right = arrow(copy.right).getBoundingClientRect();
      await expect(left.left).toBeLessThan(right.left);
      if (index < order.length - 1) {
        await userEvent.click(handle);
        await expect(handle).toHaveAttribute('aria-pressed', 'false');
        await expect(
          canvas.queryByRole('button', { name: copy.up }),
        ).not.toBeInTheDocument();
      }
    }
  },
});

export const PickedUp: Story = pickedUp(
  ['resize', 'move'],
  false,
  'After a click, Enter or Space on a handle, its four direction buttons show. The story picks up the resize handle, drops it, then picks up the move handle and leaves that open.',
);

export const PickedUpRTL: Story = pickedUp(
  ['move', 'resize'],
  true,
  'The direction buttons in RTL. Left and Right keep their screen sides. The story picks up the move handle, drops it, then picks up the resize handle and leaves that open.',
);

const handleColumns = (
  type: 'move' | 'resize',
): Array<['move' | 'resize', string | undefined]> => [
  [type, undefined],
  [type, `${type}-hover`],
  [type, `${type}-focus`],
  [type, undefined],
];

export const StateMatrix: Story = {
  name: 'State matrix',
  parameters: {
    frame: false,
    // Centred layout clips the left of content wider than the viewport and
    // cannot scroll to it, and this matrix is wider than most viewports.
    layout: 'padded',
    controls: { disable: true },
    docs: {
      canvas: { sourceState: 'none' as const },
      description: {
        story:
          'The tile states first: View has no editing controls, Edit adds the handles, remove and the actions menu, Edit hover changes the border, Active is a picked-up handle with a 2px primary border and large shadow, and Hidden has a dashed border and a badge. Below that, each handle Type (Move, Resize) against each State (Rest, Hover, Focus, Active). Active is a handle that is picked up, so its four direction buttons show.',
      },
    },
    pseudo: {
      hover: [
        '[data-matrix-state="tile-hover"] .mds-board-tile',
        '[data-matrix-state="move-hover"] .mds-drag-handle--move .mds-drag-handle-control',
        '[data-matrix-state="resize-hover"] .mds-drag-handle--resize .mds-drag-handle-control',
      ],
      focusVisible: [
        '[data-matrix-state="move-focus"] .mds-drag-handle--move .mds-drag-handle-control',
        '[data-matrix-state="resize-focus"] .mds-drag-handle--resize .mds-drag-handle-control',
      ],
    },
  },
  play: async ({ canvas }) => {
    // Only the two Active handle cells are picked up, so only they show arrows.
    await expect(
      canvas.getAllByRole('button', { name: labels.up }),
    ).toHaveLength(2);
    // Edit hover: the border takes the hover colour, not the resting one.
    const hovered = canvas.getByRole('region', {
      name: 'Block title, Edit hover',
    });
    await waitFor(
      async () => {
        const border = await borderColor(
          hovered,
          '--mds-border-interactive-primary-hover',
        );
        await expect(border.actual).toBe(border.expected);
        const rest = await borderColor(hovered, '--mds-border-default');
        await expect(border.actual).not.toBe(rest.expected);
      },
      { timeout: 2000 },
    );
  },
  render: () => (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--mds-spacing-xl)',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 'var(--mds-spacing-lg)',
        }}
      >
        {tileStates.map((state) => (
          <div
            key={state.key}
            data-matrix-state={state.state}
            style={cellStyle}
          >
            <span>{state.label}</span>
            <div style={frameStyle}>
              <BoardTile
                title={`Block title, ${state.label}`}
                labels={labels}
                content={content}
                onRemove={() => undefined}
                actions={actions}
                {...state.props}
              />
            </div>
          </div>
        ))}
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, auto)',
          gap: 'var(--mds-spacing-lg)',
          alignItems: 'start',
        }}
      >
        {(['Rest', 'Hover', 'Focus', 'Active'] as const).map((label) => (
          <span key={label}>{label}</span>
        ))}
        {(['Move', 'Resize'] as const).map((type) =>
          handleColumns(type === 'Move' ? 'move' : 'resize').map(
            ([mode, state], index) => (
              <div
                key={`${type}-${index}`}
                data-matrix-state={state}
                style={cellStyle}
              >
                <div style={{ inlineSize: '16rem', blockSize: '10rem' }}>
                  <BoardTile
                    title={`${type} handle ${index + 1}`}
                    labels={labels}
                    content={content}
                    editing
                    interaction={index === 3 ? { mode, phase: 'picked' } : null}
                    onRemove={() => undefined}
                    actions={actions}
                  />
                </div>
                <span>{type}</span>
              </div>
            ),
          ),
        )}
      </div>
    </div>
  ),
};
