import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useRef, useState } from 'react';
import { useArgs } from 'storybook/preview-api';
import { expect, screen, waitFor } from 'storybook/test';
import { Button } from '../button/index.js';
import { Combobox } from '../combobox/index.js';
import { Dropdown, DropdownItemAction } from '../dropdown/index.js';
import { Input } from '../input/index.js';
import { Tooltip } from '../tooltip/index.js';
import type { ModalPrimaryAction, ModalProps } from './Modal.js';
import { Modal } from './Modal.js';

// Args that exist only in the stories, not on Modal.
type StoryOnlyArgs = Pick<DemoProps, 'primaryActionVariant'>;

// open and onClose come from the story args (the Controls and Actions panels).
type DemoProps = Omit<ModalProps, 'open' | 'onClose'> &
  Partial<Pick<ModalProps, 'open' | 'onClose'>> & {
    /** Story-only: lifts `primaryAction.variant` into its own control. */
    primaryActionVariant?: ModalPrimaryAction['variant'];
    /** Story-only: render the modal open on first load. */
    initiallyOpen?: boolean;
    /** Story-only: `updateArgs` from `useArgs`, used to keep the `open` control in step. */
    updateArgs?: (args: { open: boolean }) => void;
  };

/**
 * Story-only wrapper: Modal is controlled, so the stories own the open state
 * and add a trigger to reopen it after it closes.
 */
const ModalDemo = ({
  initiallyOpen = true,
  open: openArg,
  onClose: onCloseArg,
  updateArgs,
  primaryActionVariant,
  ...args
}: DemoProps) => {
  const [open, setOpenState] = useState(initiallyOpen);
  // Keeps the `open` control in step with the modal, so closing it (or opening
  // it from the trigger) flips the control as well as the other way round.
  const setOpen = (nextOpen: boolean) => {
    setOpenState(nextOpen);
    // Optional: callers outside a story function (none today) may not have one.
    updateArgs?.({ open: nextOpen });
  };

  // The arg defaults to true, but stories that start closed (the docs page and
  // OpenFromTrigger) would show a control that disagrees with the modal.
  useEffect(() => {
    if (!initiallyOpen) {
      updateArgs?.({ open: false });
    }
    // Mount only: later changes are handled by setOpen and the control.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Apply the `open` control when it changes, not on first render: the arg
  // defaults to true, which would reopen the stories that start closed (the
  // docs page and OpenFromTrigger). Adjusting state during render is React's
  // pattern for deriving state from a changed prop.
  const [previousOpenArg, setPreviousOpenArg] = useState(openArg);
  if (openArg !== previousOpenArg) {
    setPreviousOpenArg(openArg);
    if (openArg !== undefined) {
      setOpenState(openArg);
    }
  }

  const close = () => {
    setOpen(false);
    // Lets the Actions panel log the close.
    onCloseArg?.();
  };

  return (
    <>
      <Button label="Open modal" onClick={() => setOpen(true)} />
      <Modal
        {...args}
        primaryAction={{
          ...args.primaryAction,
          // The control wins, so changing it always shows in the modal.
          variant: primaryActionVariant ?? args.primaryAction.variant,
        }}
        open={open}
        onClose={close}
        // The Modal never closes from the secondary action, so the demo does it
        // here, as a consumer would, after the story's own handler runs.
        secondaryAction={
          args.secondaryAction && {
            ...args.secondaryAction,
            onClick: (event) => {
              args.secondaryAction?.onClick(event);
              close();
            },
          }
        }
      />
    </>
  );
};

/**
 * Tabs forwards and backwards past the end of the modal and checks focus never
 * settles outside it (WCAG 2.4.3). Six presses is more than the focusable
 * controls in any story here, so the trap has to wrap.
 */
const expectFocusTrapped = async (
  userEvent: { tab: (options?: { shift?: boolean }) => Promise<void> },
  dialog: HTMLElement,
) => {
  // Floating UI wraps the modal in focus guards that briefly take focus and
  // then move it back inside, so wait for focus to settle rather than reading
  // it on the same tick as the key press. It still fails if focus stays out.
  const expectFocusInside = () =>
    waitFor(async () => {
      await expect(dialog).toContainElement(
        document.activeElement as HTMLElement,
      );
    });
  for (let index = 0; index < 6; index += 1) {
    await userEvent.tab();
    await expectFocusInside();
  }
  for (let index = 0; index < 6; index += 1) {
    await userEvent.tab({ shift: true });
    await expectFocusInside();
  }
};

const longMessage = Array(20)
  .fill(
    'People must read and acknowledge this message before they carry on, so it can run longer than the space the modal has.',
  )
  .join(' ');

const meta = {
  title: 'Components/Modal',
  component: Modal,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs', 'test', 'stable'],
  argTypes: {
    open: {
      control: { type: 'boolean' },
      description: 'Whether the modal is open. The modal is controlled.',
      table: { type: { summary: 'boolean' } },
    },
    onClose: {
      action: 'closed',
      control: false,
      description:
        'Called when people close the modal with the Close button, Esc or an outside click.',
      table: { type: { summary: '() => void' } },
    },
    title: {
      control: { type: 'text' },
      description:
        'Title, rendered as an h2. It is the modal’s accessible name.',
      table: { type: { summary: 'string' } },
    },
    closeAriaLabel: {
      control: { type: 'text' },
      description: 'Accessible name for the Close button.',
      table: { type: { summary: 'string' } },
    },
    children: {
      control: { type: 'text' },
      description:
        'Content slot for the body: any content the task needs. The stories use plain text; pass elements for anything richer. Start any headings at level 3.',
      table: { type: { summary: 'ReactNode' } },
    },
    primaryAction: {
      control: { type: 'object' },
      description:
        'The action that completes the task. Always shown. Edit the `label` here; in the real prop `variant` sits inside this object too, but the story lifts it into the `primaryActionVariant` control below so it is easy to find.',
      table: { type: { summary: 'ModalPrimaryAction' } },
    },
    // Story-only: not a Modal prop. ModalDemo merges it into `primaryAction`.
    primaryActionVariant: {
      control: { type: 'inline-radio' },
      options: ['primary', 'danger'],
      description:
        'Story control for `primaryAction.variant`. Use `danger` only when the action is destructive and hard to undo.',
      table: {
        category: 'primaryAction',
        type: { summary: 'primary | danger' },
        defaultValue: { summary: 'primary' },
      },
    },
    secondaryAction: {
      control: { type: 'object' },
      description:
        'The other answer to the title’s question. Leave out when there is no other answer. `onClick` is required: the Modal never closes itself from this action.',
      table: { type: { summary: 'ModalSecondaryAction' } },
    },
    // The real prop is an object chosen by `kind`. The story offers a select that
    // maps each name to a ready-made object, so the options are discoverable.
    // Story args must equal a mapped object for the select to show it.
    footerContent: {
      control: { type: 'select' },
      options: ['None', 'Supporting text', 'Button', 'Link', 'Checkbox'],
      mapping: {
        None: undefined,
        'Supporting text': {
          kind: 'supporting-text',
          text: '4 students selected',
        },
        Button: { kind: 'button', label: 'Preview' },
        Link: { kind: 'link', label: 'What is MoodleNet?', href: '#' },
        Checkbox: { kind: 'checkbox', label: 'Notify students by email' },
      },
      description:
        'One optional footer element, chosen with `kind`: `supporting-text`, `button`, `link` or `checkbox`. The story control picks a ready-made example of each.',
      table: { type: { summary: 'ModalFooterContent' } },
    },
    role: {
      control: { type: 'select' },
      options: ['dialog', 'alertdialog'],
      description:
        'Use `alertdialog` for a confirmation that needs an immediate answer.',
      table: {
        type: { summary: 'dialog | alertdialog' },
        defaultValue: { summary: 'dialog' },
      },
    },
    initialFocusRef: {
      control: false,
      description:
        'Element to focus on open instead of the first interactive control.',
      table: { type: { summary: 'RefObject<HTMLElement | null>' } },
    },
  },
  args: {
    open: true,
    onClose: () => {},
    title: 'Publish quiz?',
    closeAriaLabel: 'Close',
    primaryAction: { label: 'Publish' },
    primaryActionVariant: 'primary',
    secondaryAction: { label: 'Cancel', onClick: () => {} },
    children: 'Students will be able to see it straight away.',
  },
  // An open Modal takes focus and covers the viewport, so on the docs page every
  // story starts closed (trigger only). Otherwise each story would steal focus
  // from the last as the page loads.
  // `updateArgs` is not on the story context: it only comes from `useArgs`,
  // which has to be called here, in the story function. Taking it from the
  // context gives `undefined`, so the `open` control would never follow the modal.
  render: function Render(args, { viewMode }) {
    const [, updateArgs] = useArgs<{ open: boolean }>();
    return (
      <ModalDemo
        {...args}
        initiallyOpen={viewMode !== 'docs'}
        updateArgs={updateArgs}
      />
    );
  },
} satisfies Meta<ModalProps & StoryOnlyArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Layering check for a layer opened inside the modal. `toBeVisible` passes for an
 * element that is painted behind the modal's overlay, so this asks the browser
 * which element is actually at the layer's centre. The layer must be it (or
 * contain it), or people could not click it.
 */
const expectOnTop = async (layer: HTMLElement) => {
  const box = layer.getBoundingClientRect();
  const hit = document.elementFromPoint(
    box.x + box.width / 2,
    box.y + box.height / 2,
  );
  await expect(hit).not.toBeNull();
  await expect(layer.contains(hit)).toBe(true);
};

/** The standard modal: a title, body, the secondary and primary actions and the Close button. */
export const Default: Story = {
  // Size has no prop: sm, md and lg follow the viewport. Snapshot below sm
  // (footer content above the actions, smaller title and Close), at md and at lg
  // (1280 px).
  parameters: { chromatic: { viewports: [375, 768, 1280] } },
  play: async ({ userEvent }) => {
    // The modal is portaled to document.body via FloatingPortal, so use screen.
    const dialog = await screen.findByRole('dialog', { name: 'Publish quiz?' });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute('aria-modal', 'true');
    // Focus moves to the first interactive control, the Close button.
    await waitFor(async () => {
      await expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    });
    await expectFocusTrapped(userEvent, dialog);

    // ZeroHeight: the Close button's target is at least 24 x 24 px. Its icon is
    // smaller, so probe points just outside the icon but inside 24 px.
    const close = screen.getByRole('button', { name: 'Close' });
    const box = close.getBoundingClientRect();
    const centreX = box.x + box.width / 2;
    const centreY = box.y + box.height / 2;
    for (const [offsetX, offsetY] of [
      [11, 0],
      [-11, 0],
      [0, 11],
      [0, -11],
    ]) {
      await expect(
        document.elementFromPoint(centreX + offsetX, centreY + offsetY),
      ).toBe(close);
    }
  },
};

/**
 * Opens from a trigger and traps focus. The Close button and the secondary
 * action both close it, and focus returns to the trigger. The play function ends with the modal closed, so
 * Chromatic would only snapshot the trigger; snapshots are disabled and
 * `Default` covers the visuals.
 */
export const OpenFromTrigger: Story = {
  render: function Render(args) {
    const [, updateArgs] = useArgs<{ open: boolean }>();
    return (
      <ModalDemo {...args} initiallyOpen={false} updateArgs={updateArgs} />
    );
  },
  parameters: { chromatic: { disableSnapshot: true } },
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Open modal' });
    await userEvent.click(trigger);
    await screen.findByRole('dialog', { name: 'Publish quiz?' });
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(async () => {
      await expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    // Focus returns to the element that opened the modal.
    await waitFor(async () => {
      await expect(trigger).toHaveFocus();
    });

    // The secondary action closes it too, and focus returns again.
    await userEvent.click(trigger);
    // The trap must hold on a re-open too (MDL-70739).
    await expectFocusTrapped(
      userEvent,
      await screen.findByRole('dialog', { name: 'Publish quiz?' }),
    );
    await userEvent.click(
      await screen.findByRole('button', { name: 'Cancel' }),
    );
    await waitFor(async () => {
      await expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    await waitFor(async () => {
      await expect(trigger).toHaveFocus();
    });
  },
};

/** The secondary action is optional. Leave it out when there is no other answer, such as a message people acknowledge. */
export const NoSecondaryAction: Story = {
  args: {
    title: 'Time’s up',
    secondaryAction: undefined,
    primaryAction: { label: 'Review attempt' },
    children: 'Your answers have been submitted.',
  },
};

/**
 * A confirmation that needs an immediate answer uses `alertdialog`, with its
 * message linked as the description. The `danger` primary action is for
 * destructive actions that are hard to undo. `initialFocusRef` moves focus to
 * the least destructive action instead of the first control.
 */
export const Confirmation: Story = {
  render: function Render(args, { viewMode }) {
    const [, updateArgs] = useArgs<{ open: boolean }>();
    const cancelRef = useRef<HTMLButtonElement>(null);
    return (
      <ModalDemo
        {...args}
        initiallyOpen={viewMode !== 'docs'}
        updateArgs={updateArgs}
        initialFocusRef={cancelRef}
        secondaryAction={{ label: 'Cancel', ref: cancelRef, onClick: () => {} }}
      />
    );
  },
  args: {
    role: 'alertdialog',
    title: 'Delete course?',
    primaryAction: { label: 'Delete' },
    primaryActionVariant: 'danger',
    'aria-describedby': 'confirmation-message',
    children: (
      <p id="confirmation-message">
        This removes the course and its content. It can’t be undone.
      </p>
    ),
  },
  play: async () => {
    const dialog = await screen.findByRole('alertdialog', {
      name: 'Delete course?',
    });
    await expect(dialog).toHaveAccessibleDescription(
      'This removes the course and its content. It can’t be undone.',
    );
    await waitFor(async () => {
      await expect(
        screen.getByRole('button', { name: 'Cancel' }),
      ).toHaveFocus();
    });
  },
};

/**
 * One optional element sits beside the actions (above them on small screens).
 * Supporting text is a short note or status and can’t contain links. A ghost
 * button is a low-prominence extra action. A link points to related help. A
 * checkbox is an option about the action. Use the control to switch between them.
 */
export const FooterContent: Story = {
  parameters: { chromatic: { viewports: [375, 768, 1280] } },
  args: {
    title: 'Add students?',
    primaryAction: { label: 'Add students' },
    footerContent: {
      kind: 'supporting-text',
      text: '4 students selected',
    },
  },
};

/** A ghost button: a low-prominence extra action that doesn’t complete the task. */
export const FooterButton: Story = {
  args: {
    title: 'Post announcement?',
    primaryAction: { label: 'Post' },
    footerContent: { kind: 'button', label: 'Preview' },
  },
};

/** A link to related help or a resource. */
export const FooterLink: Story = {
  args: {
    title: 'Share quiz?',
    primaryAction: { label: 'Share' },
    footerContent: { kind: 'link', label: 'What is MoodleNet?', href: '#' },
  },
};

/** A checkbox: an option about the action, such as an opt-out or a side effect. */
export const FooterCheckbox: Story = {
  args: {
    title: 'Extend due date?',
    primaryAction: { label: 'Extend' },
    footerContent: { kind: 'checkbox', label: 'Notify students by email' },
  },
};

/** A long title wraps and doesn’t truncate. Past 560 px overall the body scrolls and the header and footer stay in view. The body becomes a tab stop so it can be scrolled with the keyboard. */
export const Overflow: Story = {
  parameters: {
    docs: {
      canvas: { sourceState: 'none' },
    },
  },
  args: {
    title:
      'Are you sure you want to accept every change you have made to the terms of use for this course section?',
    primaryAction: { label: 'Accept' },
    // One long paragraph is enough to overflow the body and make it scroll.
    children: longMessage,
  },
};

/**
 * Layers opened from inside the modal: a Dropdown menu, a Tooltip and a Combobox
 * listbox. Each is checked in a real browser (jsdom does not paint) to be the
 * element actually on top of the modal, because `toBeVisible` also passes for
 * something painted behind the overlay. The menu and listbox must close on Esc
 * before the modal does. The play function resets each layer before the next
 * and ends with the modal open.
 */
export const WithLayers: Story = {
  args: {
    title: 'Add members',
    primaryAction: { label: 'Add' },
    children: (
      <div style={{ display: 'grid', gap: 'var(--mds-spacing-md)' }}>
        <Dropdown label="Options">
          <DropdownItemAction label="Duplicate" />
          <DropdownItemAction label="Archive" />
        </Dropdown>
        <Tooltip label="Members can see this section straight away">
          <Button label="Who can see this?" variant="secondary" />
        </Tooltip>
        <Combobox
          label="Members"
          options={[
            { value: 'jose', label: 'José Alvarez' },
            { value: 'maria', label: 'Maria Jose' },
          ]}
          clearLabel="Clear all"
          showOptionsLabel="Show options"
          removeLabel={(name: string) => `Remove ${name}`}
          loadingLabel="Loading results…"
          noResultsLabel={(query: string) => `No matches for '${query}'`}
          resultsAnnouncement={(count: number) => `${count} results available`}
        />
      </div>
    ),
  },
  play: async ({ userEvent }) => {
    await screen.findByRole('dialog', { name: 'Add members' });

    // Dropdown: the menu is portaled to the body, outside the modal, so its own
    // z-index must put it above the modal's overlay.
    await userEvent.click(screen.getByRole('button', { name: 'Options' }));
    await expectOnTop(await screen.findByRole('menu'));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
    // The first Esc only dismissed the menu.
    await expect(screen.getByRole('dialog')).toBeVisible();

    // Tooltip: its layer sits above the modal. Esc is not pressed, so the tooltip
    // is closed by moving the pointer away.
    const tooltipTrigger = screen.getByRole('button', {
      name: 'Who can see this?',
    });
    await userEvent.hover(tooltipTrigger);
    await expectOnTop(await screen.findByRole('tooltip'));
    await userEvent.unhover(tooltipTrigger);
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    // Combobox: Esc closes the listbox and leaves the modal open. The second Esc
    // only clears the text and the third closes the modal, so neither is pressed
    // here: the modal must stay open for the next layer check and the snapshot.
    await userEvent.type(screen.getByRole('combobox'), 'j');
    await expectOnTop(await screen.findByRole('listbox'));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
    await expect(screen.getByRole('dialog')).toBeVisible();
  },
};

/** With input in the body, an outside click does nothing. Esc still closes it (covered in the unit tests). */
export const WithForm: Story = {
  args: {
    title: 'Rename section',
    primaryAction: { label: 'Rename' },
    children: <Input label="Section name" defaultValue="Week 1" />,
  },
  // Ends with the modal open so Chromatic snapshots the form.
  play: async ({ userEvent }) => {
    await screen.findByRole('dialog', { name: 'Rename section' });
    await userEvent.click(document.body);
    await expect(screen.getByRole('dialog')).toBeVisible();
  },
};

/** On a short screen (a phone held sideways, 844 x 390) the modal is capped to the viewport height, so the Close button and actions stay reachable and the body scrolls. */
export const ShortScreen: Story = {
  parameters: {
    viewport: {
      options: {
        shortScreen: {
          name: 'Short screen (landscape phone)',
          styles: { width: '844px', height: '390px' },
        },
      },
    },
  },
  globals: { viewport: { value: 'shortScreen', isRotated: false } },
  args: {
    title: 'Accept the terms of use?',
    primaryAction: { label: 'Accept' },
    children: longMessage,
  },
  play: async () => {
    const dialog = await screen.findByRole('dialog', {
      name: 'Accept the terms of use?',
    });
    // The whole modal, including the Close button and the primary action, fits
    // inside the viewport instead of running off the top and bottom.
    const box = dialog.getBoundingClientRect();
    await expect(box.top).toBeGreaterThanOrEqual(0);
    await expect(box.bottom).toBeLessThanOrEqual(window.innerHeight);
  },
};

/** Wraps the modal in a `dir="rtl"` container to verify the layout mirrors with CSS logical properties. */
export const RightToLeft: Story = {
  parameters: {
    docs: {
      canvas: { sourceState: 'none' },
    },
  },
  args: {
    title: 'نشر الاختبار؟',
    closeAriaLabel: 'إغلاق',
    primaryAction: { label: 'نشر' },
    secondaryAction: { label: 'إلغاء', onClick: () => {} },
    footerContent: { kind: 'supporting-text', text: 'ملاحظة قصيرة' },
    children: 'سيتمكن الطلاب من رؤيته على الفور.',
  },
  decorators: [
    (Story) => (
      <div dir="rtl">
        <Story />
      </div>
    ),
  ],
  // The modal is portaled out of the dir wrapper, so check it still mirrors.
  play: async () => {
    const dialog = await screen.findByRole('dialog');
    await expect(getComputedStyle(dialog).direction).toBe('rtl');
    // In RTL the title starts on the right and the Close button sits on the left.
    const title = screen.getByRole('heading', { level: 2 });
    const close = screen.getByRole('button', { name: 'إغلاق' });
    await expect(close.getBoundingClientRect().x).toBeLessThan(
      title.getBoundingClientRect().x,
    );
  },
  tags: ['test', 'stable'],
};
