// url=https://www.figma.com/design/bPRkRtSszcbWw9f9p9rXvA/branch/CA6fMEFzC5EewJxADhCIu3/Moodle-Design-System?node-id=17249-5113
// source=https://github.com/moodlehq/design-system/blob/main/components/modal/Modal.tsx
// component=Modal

import figma from 'figma';

const title = figma.selectedInstance.getString('Title');

// Secondary action is a boolean in Figma and an optional object in code.
const secondaryAction = figma.selectedInstance.getBoolean('Secondary action', {
  true: figma.helpers.react.identifier(
    "{ label: 'Secondary label', onClick: () => {} }",
  ),
  false: undefined,
});

// Footer content is one optional element: the Figma value picks the `kind`.
const footerContent = figma.selectedInstance.getEnum('Footer content', {
  'Supporting text': figma.helpers.react.identifier(
    "{ kind: 'supporting-text', text: 'Supporting text' }",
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
// Content slot is the children of Modal, so it needs a wrapping element.
const template = {
  id: 'Modal',
  imports: ["import { Modal } from './Modal';"],
  example: figma.code`<Modal
  open${figma.helpers.react.renderProp('title', title)}
  closeAriaLabel="Close"
  primaryAction={{ label: 'Primary label' }}${figma.helpers.react.renderProp(
    'secondaryAction',
    secondaryAction,
  )}${figma.helpers.react.renderProp('footerContent', footerContent)}
  onClose={onClose}
>
  {/* Content slot */}
</Modal>`,
};

export default template;
