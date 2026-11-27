// url=https://www.figma.com/design/bPRkRtSszcbWw9f9p9rXvA/Moodle-Design-System?node-id=17249-5113&m=dev
// source=https://github.com/moodlehq/design-system/blob/main/components/modal/Modal.tsx
// component=Modal

import figma from 'figma';

const title = figma.selectedInstance.getString('Title');
const supportingText = figma.selectedInstance.getString('Supporting text');
// Content slot is a Figma slot; the code equivalent is the children of Modal.
const content = figma.selectedInstance.getSlot('Content slot');

// Secondary action is a boolean in Figma and an optional object in code.
const secondaryAction = figma.selectedInstance.getBoolean('Secondary action', {
  true: figma.helpers.react.identifier(
    "{ label: 'Secondary label', onClick: () => {} }",
  ),
  false: undefined,
});

// Footer content is one optional element: the Figma value picks the `kind`.
const footerContent = figma.selectedInstance.getEnum('Footer content', {
  None: undefined,
  'Supporting text': figma.helpers.react.identifier(
    `{ kind: 'supporting-text', text: ${JSON.stringify(supportingText)} }`,
  ),
  Button: figma.helpers.react.identifier(
    "{ kind: 'button', label: 'Button label' }",
  ),
  Link: figma.helpers.react.identifier(
    "{ kind: 'link', label: 'Link label', href: '#' }",
  ),
  Checkbox: figma.helpers.react.identifier(
    "{ kind: 'checkbox', label: 'Checkbox label' }",
  ),
});

// Size has no code prop: sm, md and lg follow the viewport width.
const template = {
  id: 'Modal',
  imports: ["import { Modal } from './Modal.js';"],
  example: figma.code`<Modal
  open${figma.helpers.react.renderProp('title', title)}
  closeAriaLabel="Close"
  primaryAction={{ label: 'Primary label' }}${figma.helpers.react.renderProp(
    'secondaryAction',
    secondaryAction,
  )}${figma.helpers.react.renderProp('footerContent', footerContent)}
  onClose={onClose}
>
  ${content}
</Modal>`,
};

export default template;
