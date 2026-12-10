// url=https://www.figma.com/design/mrbROleDjBVBBQENbK8gXw/Block-tile?node-id=16973-123
// source=https://github.com/moodlehq/design-system/blob/main/components/_internal/DragHandle.tsx
// component=DragHandle

import figma from 'figma';

// DragHandle is internal (not exported from the package). BoardTile renders the
// Move and Resize handles when `editing` is set. Consumers set `active` on
// BoardTile after a click, Enter or Space pickup. Rest, Hover and Focus are
// interaction states with no prop. The first example is for consumers, the
// second for contributors working on the handle itself.
const type = figma.selectedInstance.getEnum('Type', {
  Move: 'move',
  Resize: 'resize',
});
const active = figma.selectedInstance.getEnum('State', { Active: true })
  ? type
  : undefined;

// `labels` is the caller-supplied translated strings object, never defaulted.
const template = {
  id: 'DragHandle',
  imports: [
    "import { BoardTile } from '@moodlehq/design-system';",
    "import { DragHandle } from '../_internal/DragHandle.js';",
  ],
  example: figma.code`// Consumers: the handle is part of BoardTile.
<BoardTile title="Timeline" labels={labels} editing${figma.helpers.react.renderProp(
    'active',
    active,
  )} />

// Contributors: the internal component.
<DragHandle
  mode="${type ?? 'move'}"
  label={labels.${type ?? 'move'}}
  instructionsId={instructionsId}
  controlsLabel={labels.${type ?? 'move'}Controls}
  directionLabels={labels}
  pressed={${active ? 'true' : 'false'}}
  arrows={false}
/>`,
};

export default template;
