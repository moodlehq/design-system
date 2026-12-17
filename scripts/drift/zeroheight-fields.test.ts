import { describe, expect, it } from 'vitest';

import { readZeroHeightPage } from './zeroheight-fields';

// Trimmed from the live Button page (read 2026-12-16): values as `code` and **bold**.
const BUTTON = `---
title: Button
status: Ready
---

# Usage
## Overview

Buttons let users trigger actions.

## Variants

### Variant

Button has 2 props that change how it looks: \`variant\` and \`size\`. The \`variant\` value sets both the colour and the style, e.g. \`outline-primary\`. If you leave it out, you get \`primary\`.

| **Variant** | **When to use** |
| :--- | --- |
| ![](zeroheight://image/1/a) | **Primary ** The single most important action. |
| ![](zeroheight://image/1/b) | **Ghost ** Low-emphasis actions. |

---

### Fill or outline

| **Variant** | **When to use** |
| :--- | --- |
| ![](zeroheight://image/1/c) | **Fill (\`primary\`, \`secondary\`, \`danger\`)** Default style. |
| ![](zeroheight://image/1/d) | **Outline (\`outline-primary\`, \`outline-secondary\`, \`outline-danger\`)** Lighter. |

---

### Size

Set with the \`size\` prop. If you leave it out, you get \`md\`.

| **Variant** | **When to use** |
| :--- | --- |
| ![](zeroheight://image/1/e) | **Large (\`lg\`)** Hero areas. |
| ![](zeroheight://image/1/f) | **Medium (\`md\`, default)** The standard size. |
| ![](zeroheight://image/1/g) | **Small (\`sm\`)** Dense layouts. |

---

### Icon-only

A button is icon-only when it has a \`startIcon\` or \`endIcon\` and no \`label\`. Use \`size="lg"\`.

## Guidelines

### Content guidelines

Use \`sm\` sparingly.
`;

// Trimmed from the Tooltip page: no backticks, values are headings in table cells.
const TOOLTIP = `---
title: Tooltip
status: Ready
---

## Variants
### Variant
Set with the variant prop. If you leave it out, you get dark.
| **Variant** | **When to use** |
| - | - |
| | #### Dark (default) Use Dark as the default for tooltips on light backgrounds. |
| | #### Light Use Light for tooltips on dark backgrounds or dark surfaces. |
*** ** * ** ***
### Placement
Set with the placement prop. If you leave it out, you get top.
| **Variant** | **When to use** |
| - | - |
| | #### Top (default) Tooltip appears above the trigger. |
| | #### Bottom Tooltip appears below the trigger. |
## Guidelines
`;

describe('readZeroHeightPage', () => {
  it('reads values and defaults per prop subsection from code formatting', () => {
    const page = readZeroHeightPage(BUTTON);
    expect(page.status).toBe('Ready');
    expect(page.props.get('size')).toEqual({
      values: ['lg', 'md', 'sm'],
      default: 'md',
    });
    // `variant` and `size` are prop names, not values; `outline-primary` is.
    expect(page.props.get('variant')).toEqual({
      values: ['outline-primary', 'primary'],
      default: 'primary',
    });
  });

  it('stops each subsection at the next heading and ignores prose outside Variants', () => {
    const page = readZeroHeightPage(BUTTON);
    // Content guidelines sit outside Variants, so they have no subsection of their own.
    expect(page.props.has('content guidelines')).toBe(false);
    // Values from the Icon-only prose do not leak into Size, and `size="lg"` is not a value.
    expect(page.props.get('size')?.values).toEqual(['lg', 'md', 'sm']);
    expect(page.props.get('icon-only')?.values).not.toContain('lg');
  });

  it('counts a value described under another subsection as mentioned', () => {
    const page = readZeroHeightPage(BUTTON);
    expect(page.mentions('outline-danger')).toBe(true); // only under "Fill or outline"
    expect(page.mentions('ghost')).toBe(true); // bold, no backticks
    expect(page.mentions('xs')).toBe(false);
  });

  it('reads values written as headings and plain words', () => {
    const page = readZeroHeightPage(TOOLTIP);
    expect(page.props.get('variant')?.default).toBe('dark');
    expect(page.props.get('placement')?.default).toBe('top');
    expect(page.mentions('light')).toBe(true);
    expect(page.mentions('bottom')).toBe(true);
    expect(page.mentions('left')).toBe(false);
  });

  it('matches a hyphenated value written as words', () => {
    const page = readZeroHeightPage(
      '---\ntitle: X\n---\n\n## Variants\n### Variant\nOutline primary is lighter.\n',
    );
    expect(page.mentions('outline-primary')).toBe(true);
  });

  it('does not match part of a longer word', () => {
    const page = readZeroHeightPage(
      '---\ntitle: X\n---\n\n## Variants\n### Size\nUse smaller sizes with care.\n',
    );
    expect(page.mentions('sm')).toBe(false);
  });

  it('reports a page with no Variants section', () => {
    const page = readZeroHeightPage('---\ntitle: X\n---\n\n## Overview\nHi\n');
    expect(page.hasVariants).toBe(false);
    expect(page.props.size).toBe(0);
    expect(page.mentions('primary')).toBe(false);
  });
});
