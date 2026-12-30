// url=https://www.figma.com/design/bPRkRtSszcbWw9f9p9rXvA/Moodle-Design-System?node-id=16968-650
// source=https://github.com/moodlehq/design-system/blob/main/components/board-tile/BoardTile.tsx
// component=BoardTile

import figma from 'figma';

const title = figma.selectedInstance.getString('Title');
// Hidden sets `hidden`. Edit, Edit hover and Active are looks of an editing
// tile; Active is the `interaction` placeholder below, set by a handle pickup.
const editing = figma.selectedInstance.getEnum('State', {
  Edit: true,
  'Edit hover': true,
  Active: true,
  Hidden: true,
});
const hidden = figma.selectedInstance.getEnum('State', { Hidden: true });
// Placeholder: labels are caller-supplied translated strings, never defaulted.
const labels = figma.helpers.react.identifier('labels');
const content = figma.helpers.react.identifier('content');
// Placeholders. Remove and the actions menu only render when these are passed,
// and every editing state in Figma shows them. Hidden shows them too.
const onRemove = figma.selectedInstance.getEnum('State', {
  Edit: figma.helpers.react.identifier('onRemove'),
  'Edit hover': figma.helpers.react.identifier('onRemove'),
  Active: figma.helpers.react.identifier('onRemove'),
  Hidden: figma.helpers.react.identifier('onRemove'),
});
const actions = figma.selectedInstance.getEnum('State', {
  Edit: figma.helpers.react.identifier('actions'),
  'Edit hover': figma.helpers.react.identifier('actions'),
  Active: figma.helpers.react.identifier('actions'),
  Hidden: figma.helpers.react.identifier('actions'),
});
// Placeholder: { mode: 'move' | 'resize', phase: 'picked' }, only for Active.
const interaction = figma.selectedInstance.getEnum('State', {
  Active: figma.helpers.react.identifier('interaction'),
});

const example = figma.code`<BoardTile${figma.helpers.react.renderProp(
  'title',
  title,
)}${figma.helpers.react.renderProp(
  'content',
  content,
)}${figma.helpers.react.renderProp(
  'labels',
  labels,
)}${figma.helpers.react.renderProp(
  'editing',
  editing,
)}${figma.helpers.react.renderProp(
  'hidden',
  hidden,
)}${figma.helpers.react.renderProp(
  'onRemove',
  onRemove,
)}${figma.helpers.react.renderProp(
  'actions',
  actions,
)}${figma.helpers.react.renderProp('interaction', interaction)}/>`;

export default {
  id: 'BoardTile',
  imports: ["import { BoardTile } from './BoardTile';"],
  example,
};
