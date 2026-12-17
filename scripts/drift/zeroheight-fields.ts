/**
 * Reads the variants and sizes a ZeroHeight component page documents.
 *
 * Pages have no structured field table. Under "## Variants" each prop gets a
 * subsection named after it ("### Size", "### Placement"), with the values in
 * a "Variant | When to use" table and the default in a sentence ("If you leave
 * it out, you get `md`"). Authors write the values as `code`, **bold** or a
 * heading, depending on the page, so this reads all three.
 */

import { sectionByHeading } from '../lib/guidance-extras';
import { parsePage } from '../lib/zeroheight-format';

export interface ZeroHeightProp {
  /** Code-formatted values under this prop's subsection, minus prop names. */
  values: string[];
  /** The value the page says you get when the prop is left out. */
  default?: string;
}

export interface ZeroHeightPage {
  status?: string;
  /** False when the page has no "Variants" section at all. */
  hasVariants: boolean;
  /** Props with a subsection named after them (lowercased heading). */
  props: Map<string, ZeroHeightProp>;
  /**
   * Whether `value` is documented anywhere in the Variants section, as `code`,
   * **bold**, a heading or a plain word. Looser than `props` on purpose: a
   * value described under "Fill or outline" still counts for `variant`.
   */
  mentions: (value: string) => boolean;
}

const escapeRe = (s: string): string =>
  s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Value-shaped tokens: lowercase words with hyphens. Excludes `startIcon`, `size="lg"`, etc. */
const VALUE = /^[a-z][a-z0-9-]*$/;

export function readZeroHeightPage(raw: string): ZeroHeightPage {
  const { meta, body } = parsePage(raw);
  const section = sectionByHeading(body, /^Variants$/i);
  const props = new Map<string, ZeroHeightProp>();

  if (section) {
    // Split into "### Heading" subsections. A deeper heading (####) inside a
    // table cell belongs to its parent, so only ### starts a new one.
    const parts = section.split(/^###\s+/m).slice(1);
    for (const part of parts) {
      const [heading, ...rest] = part.split('\n');
      const text = rest.join('\n');
      const name = heading.replace(/\s+/g, ' ').trim().toLowerCase();
      const values = [...text.matchAll(/`([^`\n]+)`/g)]
        .map((m) => m[1])
        .filter((v) => VALUE.test(v));
      const def = text.match(/you get\s+`?([a-z][a-z0-9-]*)`?/i)?.[1];
      props.set(name, {
        values: [...new Set(values)].sort(),
        ...(def ? { default: def.toLowerCase() } : {}),
      });
    }
  }

  // The prop names themselves (`variant`, `size`) are not values.
  const propNames = new Set(props.keys());
  for (const p of props.values()) {
    p.values = p.values.filter((v) => !propNames.has(v));
  }

  const haystack = section ?? '';
  return {
    status: meta.get('status'),
    hasVariants: !!section,
    props,
    mentions: (value) => {
      // `outline-primary` may be written "outline primary" on a page.
      const forms = [value, value.replace(/-/g, ' ')].map(escapeRe);
      return forms.some((f) =>
        new RegExp(`(^|[^a-z0-9-])${f}($|[^a-z0-9-])`, 'i').test(haystack),
      );
    },
  };
}
