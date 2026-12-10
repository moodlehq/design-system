// url=https://www.figma.com/design/mrbROleDjBVBBQENbK8gXw/Block-tile?node-id=16975-287
// source=https://github.com/moodlehq/design-system/blob/main/components/board-tile/BoardTile.tsx
// component=BoardTile

import figma from 'figma';

const title = figma.selectedInstance.getString('Title');
// Only Hidden changes a prop. Edit, Edit hover and Active are interaction
// looks of an editing tile; Active is driven by a handle pickup in the dashboard.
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
)}${figma.helpers.react.renderProp('hidden', hidden)}/>`;

export default {
  id: 'BoardTile',
  imports: ["import { BoardTile } from './BoardTile';"],
  example,
};
