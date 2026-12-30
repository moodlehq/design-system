// url=https://www.figma.com/design/bPRkRtSszcbWw9f9p9rXvA/Moodle-Design-System?node-id=16968-650
// source=https://github.com/moodlehq/design-system/blob/main/components/_internal/DragHandle.tsx
// component=DragHandle

import figma from 'figma';

// DragHandle is internal (not exported from the package). BoardTile renders the
// Move and Resize handles when `editing` is set. Consumers set `interaction` on
// BoardTile, with phase `picked`, after a click, Enter or Space pickup. That is
// the handle's Active state, and it shows the direction arrows. Rest, Hover and
// Focus are interaction states with no prop. The first example is for
// consumers, the second for contributors working on the handle itself.
const type = figma.selectedInstance.getEnum('Type', {
  Move: 'move',
  Resize: 'resize',
});
// Template values are lazy, so a plain ternary on them would always take the
// same branch: map each State value instead. `pressed` and `arrows` are required
// on DragHandle, so they are always written out. Only Active is picked up, and
// only Active shows the arrows.
const flag = figma.selectedInstance.getEnum('State', {
  Rest: figma.helpers.react.identifier('false'),
  Hover: figma.helpers.react.identifier('false'),
  Focus: figma.helpers.react.identifier('false'),
  Active: figma.helpers.react.identifier('true'),
});
// Placeholder, like `labels`: { mode: 'move' | 'resize', phase: 'picked' }. The
// mode comes from the handle that was picked up. renderProp omits the prop for
// every other state.
const interaction = figma.selectedInstance.getEnum('State', {
  Active: figma.helpers.react.identifier('interaction'),
});

// `labels` is the caller-supplied translated strings object, never defaulted.
const template = {
  id: 'DragHandle',
  imports: [
    "import { BoardTile } from '@moodlehq/design-system';",
    "import { DragHandle } from '../_internal/DragHandle.js';",
  ],
  example: figma.code`// Consumers: the handle is part of BoardTile.
<BoardTile title="Timeline" labels={labels} editing${figma.helpers.react.renderProp(
    'interaction',
    interaction,
  )} />

// Contributors: the internal component.
<DragHandle
  mode="${type ?? 'move'}"
  label={labels.${type ?? 'move'}}
  instructionsId={instructionsId}
  controlsLabel={labels.${type ?? 'move'}Controls}
  directionLabels={labels}
  pressed={${flag}}
  arrows={${flag}}
/>`,
};

export default template;
