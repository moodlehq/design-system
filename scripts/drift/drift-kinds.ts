/**
 * Every kind of drift finding, and the check (report group) it belongs to.
 * One table, so a finding names its kind once and cannot disagree with its group.
 */

import type { Problem } from '../check-generated';

export const KIND_CHECK = {
  'template-sends-rejected-value': 'drift-figma-code',
  'code-value-unmapped': 'drift-figma-code',
  'figma-property-missing': 'drift-figma-variants',
  'figma-option-removed': 'drift-figma-variants',
  'figma-option-unmapped': 'drift-figma-variants',
  'ignore-entry-unused': 'drift-figma-variants',
  'page-lists-rejected-value': 'drift-zeroheight-code',
  'page-wrong-default': 'drift-zeroheight-code',
  'page-value-undocumented': 'drift-zeroheight-code',
  'page-story-link-dead': 'drift-zeroheight-storybook',
  'page-token-unknown': 'drift-zeroheight-token',
  'story-not-served': 'drift-storybook-index',
  'component-without-stories': 'drift-storybook-index',
  'docs-props-unreadable': 'drift-storybook-manifest',
  'docs-description-missing': 'drift-storybook-manifest',
  'page-story-not-served': 'drift-storybook-zeroheight',
} as const;

export type DriftKind = keyof typeof KIND_CHECK;

export const finding = (
  kind: DriftKind,
  fields: Omit<Problem, 'check' | 'kind'>,
): Problem => ({ ...fields, kind, check: KIND_CHECK[kind] });
