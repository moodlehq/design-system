/**
 * The real variant options in Figma, compared with what a Code Connect template
 * maps (MDS-731).
 *
 * `check-drift` first compares the template with the code. That never looks at
 * Figma itself, so a variant a designer adds, or an option they rename, passes
 * it. A component set's variants are layers named after their values
 * (`Placement=Left, Variant=Dark`), so reading those layer names gives the
 * options Figma really has.
 *
 * The names come from one of two places: a fixture file (offline, for tests)
 * or Figma's REST API (needs a read-only `FIGMA_ACCESS_TOKEN`).
 */

import ts from 'typescript';

import type { Problem } from '../check-generated';
import type { ParsedTemplate } from './code-connect-props';
import { finding } from './drift-kinds';

/** Figma variant property name -> the option names a template maps. */
export type TemplateEnums = Map<string, string[]>;

/** Figma variant property name -> the options the component set really has. */
export type FigmaOptions = Map<string, string[]>;

/** A template's Figma node, split from its URL. */
export interface FigmaNodeRef {
  fileKey: string;
  /** In the `11558:438` form the API uses. The URL writes `11558-438`. */
  nodeId: string;
}

export function figmaNodeRef(url: string): FigmaNodeRef | undefined {
  const m = url.match(/\/design\/([0-9a-zA-Z]+)\/[^?]*\?.*node-id=(\d+)-(\d+)/);
  return m ? { fileKey: m[1], nodeId: `${m[2]}:${m[3]}` } : undefined;
}

const keyName = (name: ts.PropertyName): string | undefined =>
  ts.isIdentifier(name) || ts.isStringLiteralLike(name) ? name.text : undefined;

/**
 * The variant properties a template reads, with the option names it maps.
 * Only `figma.selectedInstance.getEnum(...)` counts: an enum read from a nested
 * instance belongs to a different component set, so comparing it with this
 * node's variants would report drift that is not there.
 */
export function readTemplateEnums(template: string): TemplateEnums {
  const sf = ts.createSourceFile(
    'template.js',
    template,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.JS,
  );
  const found = new Map<string, Set<string>>();
  const visit = (n: ts.Node): void => {
    if (
      ts.isCallExpression(n) &&
      ts.isPropertyAccessExpression(n.expression) &&
      n.expression.name.text === 'getEnum' &&
      n.expression.expression.getText(sf) === 'figma.selectedInstance'
    ) {
      const [name, options] = n.arguments;
      if (
        name &&
        options &&
        ts.isStringLiteralLike(name) &&
        ts.isObjectLiteralExpression(options)
      ) {
        const set = found.get(name.text) ?? new Set<string>();
        for (const p of options.properties) {
          const key = ts.isPropertyAssignment(p) ? keyName(p.name) : undefined;
          if (key !== undefined) set.add(key);
        }
        found.set(name.text, set);
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return new Map([...found].map(([k, v]) => [k, [...v].sort()]));
}

/**
 * Turns variant layer names into the options each property has. A name is
 * `Prop=Option` pairs joined by commas. An option can hold a comma of its own,
 * so a comma only splits when what follows is another `Prop=`.
 */
export function parseVariantNames(names: string[]): FigmaOptions {
  const found = new Map<string, Set<string>>();
  for (const name of names) {
    for (const pair of name.split(/,\s*(?=[^=,]+=)/)) {
      const eq = pair.indexOf('=');
      if (eq < 1) continue;
      const prop = pair.slice(0, eq).trim();
      const set = found.get(prop) ?? new Set<string>();
      set.add(pair.slice(eq + 1).trim());
      found.set(prop, set);
    }
  }
  return new Map([...found].map(([k, v]) => [k, [...v].sort()]));
}

/**
 * Figma draws a component's interaction states as variants. Code styles them
 * with `:hover`, `:focus` and the like, so there is no prop for them and an
 * unmapped one is not drift. The list is explicit on purpose: a `State` option
 * outside it (Checkbox's "Unchecked") may be a real value and stays reported.
 */
const CSS_STATES = new Set(['default', 'hover', 'focus', 'pressed', 'active']);

const isCssState = (prop: string, option: string): boolean =>
  prop.toLowerCase() === 'state' && CSS_STATES.has(option.toLowerCase());

/**
 * A Figma property, or some of its options, that exists to show a design and
 * not to drive a prop: a count that only changes the picture (Pagination's
 * "Total pages"), or a state a click drives in code. It silences the "Figma has
 * X that the template never maps" warning and nothing else. A renamed or
 * removed option is still an error.
 */
export interface IgnoreEntry {
  component: string;
  property: string;
  /** Only these options. Leave out to cover the whole property. */
  options?: string[];
  /** Why this is not drift. Required, and shown in the report. */
  reason: string;
}

/** Reads and validates the ignore file. A bad entry throws, so it cannot silently ignore nothing. */
export function parseIgnores(
  json: string,
  source = 'ignore file',
): IgnoreEntry[] {
  const raw: unknown = JSON.parse(json);
  if (!Array.isArray(raw)) throw new Error(`${source}: expected an array.`);
  return raw.map((e: unknown, i) => {
    const o = e as Partial<IgnoreEntry>;
    const where = `${source}, entry ${i + 1}`;
    if (!o.component || !o.property) {
      throw new Error(`${where}: "component" and "property" are required.`);
    }
    if (!o.reason?.trim()) {
      throw new Error(`${where}: say why in "reason".`);
    }
    if (o.options && !(Array.isArray(o.options) && o.options.length)) {
      throw new Error(`${where}: "options" must be a non-empty array.`);
    }
    return {
      component: o.component,
      property: o.property,
      options: o.options,
      reason: o.reason.trim(),
    };
  });
}

const quote = (vs: string[]): string => vs.map((v) => `"${v}"`).join(', ');

/**
 * A template option Figma no longer has, or a whole property it no longer has,
 * is an error: Code Connect stops matching and shows no snippet. An option
 * Figma has that the template never maps is a warning, because the design is
 * ahead of the code rather than broken.
 *
 * Names are compared exactly. Code Connect matches them exactly, so a case
 * change in Figma is a real break and must not be smoothed over.
 */
export function compareFigmaVariants(
  component: string,
  where: string,
  mapped: TemplateEnums,
  figma: FigmaOptions,
  ignores: IgnoreEntry[] = [],
  /** Collects the entries that silenced something, so unused ones can be reported. */
  used: Set<IgnoreEntry> = new Set(),
  /** The Figma node's URL, attached to each problem so a reader can open it. */
  source?: string,
): Problem[] {
  // A node with no variants (a plain component) has nothing to compare.
  if (!figma.size) return [];
  const problems: Problem[] = [];
  for (const [prop, keys] of mapped) {
    const options = figma.get(prop);
    if (!options) {
      problems.push(
        finding('figma-property-missing', {
          source,
          component,
          prop,
          values: [...figma.keys()],
          file: where,
          message: `${component}: ${where} reads the Figma property "${prop}", which the component set no longer has (it has ${quote([...figma.keys()])}). Update the template to the renamed property.`,
        }),
      );
      continue;
    }
    const stale = keys.filter((k) => !options.includes(k));
    const unmapped = options.filter((o) => {
      if (keys.includes(o) || isCssState(prop, o)) return false;
      const entry = ignores.find(
        (e) =>
          e.component === component &&
          e.property === prop &&
          (!e.options || e.options.includes(o)),
      );
      if (entry) used.add(entry);
      return !entry;
    });
    if (stale.length) {
      problems.push(
        finding('figma-option-removed', {
          source,
          component,
          prop,
          values: stale,
          file: where,
          message: `${component}.${prop}: ${where} maps ${quote(stale)}, which Figma no longer has (it has ${quote(options)}). Update the template to the renamed options.`,
        }),
      );
    }
    if (unmapped.length) {
      problems.push(
        finding('figma-option-unmapped', {
          severity: 'warning',
          source,
          component,
          prop,
          values: unmapped,
          file: where,
          message: `${component}.${prop}: Figma has ${quote(unmapped)}, which ${where} never maps. Add the option to the template and the component, or ask design whether it is intended.`,
        }),
      );
    }
  }
  return problems;
}

/**
 * Reads the variant layer names of many Figma nodes at once, from a fixture or
 * the API. One call for all of them matters: Figma rate-limits file reads
 * tightly, so a request per component quickly returns 429.
 */
export type VariantNameSource = (
  refs: FigmaNodeRef[],
) => Promise<Map<string, string[]>>;

/** Reads names from a `{ "<nodeId>": ["Prop=Option, ...", ...] }` fixture. */
export function fixtureSource(
  fixture: Record<string, string[]>,
): VariantNameSource {
  return async (refs) =>
    new Map(
      refs.flatMap((r) =>
        fixture[r.nodeId] ? [[r.nodeId, fixture[r.nodeId]] as const] : [],
      ),
    );
}

/**
 * Figma could not be reached, or is rate limiting. That says nothing about
 * drift, so the caller skips the comparison with a notice instead of failing.
 * A rejected token is a plain Error and still fails, so a bad secret is seen.
 */
export class FigmaUnavailableError extends Error {}

/**
 * Reads names from Figma's REST API, one request per file with every node id
 * in it. Needs a token with `file_content:read` (read-only). A rejected token
 * throws, so a bad secret fails loudly and is not mistaken for "no variants".
 * A 429, a 5xx or a network failure throws FigmaUnavailableError, with how
 * long Figma says to wait where it says.
 */
export function apiSource(token: string): VariantNameSource {
  return async (refs) => {
    const byFile = new Map<string, Set<string>>();
    for (const r of refs) {
      byFile.set(r.fileKey, (byFile.get(r.fileKey) ?? new Set()).add(r.nodeId));
    }
    const found = new Map<string, string[]>();
    for (const [fileKey, ids] of byFile) {
      const url = `https://api.figma.com/v1/files/${fileKey}/nodes?ids=${encodeURIComponent([...ids].join(','))}&depth=1`;
      const res = await fetch(url, {
        headers: { 'X-Figma-Token': token },
      }).catch((err: unknown) => {
        throw new FigmaUnavailableError(
          `Figma could not be reached: ${err instanceof Error ? err.message : String(err)}`,
        );
      });
      const text = await res.text();
      if (res.status === 429) {
        const wait = res.headers.get('retry-after');
        throw new FigmaUnavailableError(
          `Figma rate limit exceeded (429)${wait ? `: retry after ${wait}s (${Math.round(Number(wait) / 3600)}h)` : ''}. The token's seat may have a low file-read limit. Use --figma-fixtures with saved names meanwhile.`,
        );
      }
      if (res.status >= 500) {
        throw new FigmaUnavailableError(`Figma answered ${res.status}`);
      }
      if (!res.ok) {
        throw new Error(`Figma nodes request failed (${res.status}): ${text}`);
      }
      const body = JSON.parse(text) as {
        nodes: Record<
          string,
          { document?: { children?: Array<{ name: string }> } } | null
        >;
      };
      for (const [id, node] of Object.entries(body.nodes)) {
        const names = node?.document?.children?.map((c) => c.name);
        if (names) found.set(id, names);
      }
    }
    return found;
  };
}

/** Compares every template against the variants its Figma node really has. */
export async function checkFigmaVariants(
  templates: ParsedTemplate[],
  read: VariantNameSource,
  where: (t: ParsedTemplate) => string,
  ignores: IgnoreEntry[] = [],
): Promise<{
  problems: Problem[];
  compared: number;
  names: Map<string, string[]>;
  /** The ignore entries that silenced at least one warning. */
  ignored: IgnoreEntry[];
}> {
  const problems: Problem[] = [];
  let compared = 0;
  const refs = templates.flatMap((t) =>
    t.figmaNode ? [figmaNodeRef(t.figmaNode) ?? []].flat() : [],
  );
  const names = await read(refs);
  const used = new Set<IgnoreEntry>();
  const comparedComponents = new Set<string>();
  for (const t of templates) {
    const ref = t.figmaNode ? figmaNodeRef(t.figmaNode) : undefined;
    const mapped = readTemplateEnums(t.template);
    const found = ref ? names.get(ref.nodeId) : undefined;
    if (!found || !mapped.size) continue;
    compared++;
    comparedComponents.add(t.component);
    problems.push(
      ...compareFigmaVariants(
        t.component,
        where(t),
        mapped,
        parseVariantNames(found),
        ignores,
        used,
        t.figmaNode,
      ),
    );
  }
  // An entry that silenced nothing is out of date, but only say so for a
  // component that was compared: a skipped one would look unused by accident.
  for (const e of ignores) {
    if (comparedComponents.has(e.component) && !used.has(e)) {
      problems.push(
        finding('ignore-entry-unused', {
          severity: 'warning',
          component: e.component,
          prop: e.property,
          values: e.options,
          file: 'scripts/drift/drift-ignore.json',
          message: `Ignore entry for ${e.component}.${e.property}${e.options ? ` (${quote(e.options)})` : ''} silenced nothing. Figma has no such unmapped option now, so remove the entry from scripts/drift/drift-ignore.json.`,
        }),
      );
    }
  }
  return { problems, compared, names, ignored: [...used] };
}
