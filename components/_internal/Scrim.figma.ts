// url=https://www.figma.com/design/bPRkRtSszcbWw9f9p9rXvA/Moodle-Design-System?node-id=17801-434&m=dev
// source=https://github.com/moodlehq/design-system/blob/main/components/_internal/Scrim.tsx
// component=Scrim

import figma from 'figma';

// The scrim has no Figma properties: the dim and blur are fixed in scrim.css.
// Scrim is internal (not exported from the package), so this snippet is for
// contributors building a layered surface such as Modal or a future drawer, not
// for consumers.
const template = {
  id: 'Scrim',
  imports: ["import { Scrim } from '../_internal/Scrim.js';"],
  example: figma.code`<Scrim lockScroll className="my-overlay-layout">
  {/* The layered surface (for example a dialog) goes here. */}
</Scrim>`,
};

export default template;
