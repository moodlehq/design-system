import { fn } from 'storybook/test';
import type { BoardTileLabels } from './BoardTile.js';

export const labels: BoardTileLabels = {
  move: 'Move Timeline',
  resize: 'Resize Timeline',
  moveInstructions:
    'Press Enter or Space to pick up. Use the arrow keys to move. Press Enter or Space to drop, or Escape to cancel.',
  resizeInstructions:
    'Press Enter or Space to pick up. Use the arrow keys to resize. Press Enter or Space to drop, or Escape to cancel.',
  up: 'Up',
  down: 'Down',
  left: 'Left',
  right: 'Right',
  moveControls: 'Move controls',
  resizeControls: 'Resize controls',
  hidden: 'Hidden from students',
  remove: 'Remove Timeline',
  actions: 'Timeline actions',
};

export const actions = [
  { id: 'configure', label: 'Configure Timeline block' },
  { id: 'hide', label: 'Hide Timeline block' },
];

export const content = (
  <p style={{ margin: 0 }}>Block content goes in this slot.</p>
);

export const frameStyle = {
  inlineSize: '38rem',
  blockSize: '20rem',
  display: 'flex',
  flexDirection: 'column' as const,
};

export const editingArgs = {
  editing: true,
  onRemove: fn(),
  actions,
};

// Arabic copy for the RTL stories, so they check real RTL text and not
// mirrored English. The other components' RTL stories do the same.
export const titleAr = 'عنوان الكتلة';

export const labelsAr: BoardTileLabels = {
  move: 'نقل الجدول الزمني',
  resize: 'تغيير حجم الجدول الزمني',
  moveInstructions:
    'اضغط Enter أو Space للالتقاط. استخدم مفاتيح الأسهم للنقل. اضغط Enter أو Space للإفلات، أو Escape للإلغاء.',
  resizeInstructions:
    'اضغط Enter أو Space للالتقاط. استخدم مفاتيح الأسهم لتغيير الحجم. اضغط Enter أو Space للإفلات، أو Escape للإلغاء.',
  up: 'أعلى',
  down: 'أسفل',
  left: 'يسار',
  right: 'يمين',
  moveControls: 'أزرار النقل',
  resizeControls: 'أزرار تغيير الحجم',
  hidden: 'مخفي عن الطلاب',
  remove: 'إزالة الجدول الزمني',
  actions: 'إجراءات الجدول الزمني',
};

export const actionsAr = [
  { id: 'configure', label: 'إعداد كتلة الجدول الزمني' },
  { id: 'hide', label: 'إخفاء كتلة الجدول الزمني' },
];

export const contentAr = (
  <p style={{ margin: 0 }}>يوضع محتوى الكتلة في هذه الفتحة.</p>
);
