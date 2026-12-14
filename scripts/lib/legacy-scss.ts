/**
 * Helpers for the legacy SCSS entrypoints (`_index.legacy.scss`).
 *
 * These files are consumed by Sass compilers that are older than the CSS they
 * are fed, notably scssphp and LibSass (SassC) in Moodle Core LMS.
 */

/**
 * LibSass treats a lowercase `min()` / `max()` as its own Sass function, which
 * only accepts numbers, so `max(var(--token), 16px)` fails to compile with
 * `"var(--token)" is not a number for 'max'`. Sass only matches the lowercase
 * name, so an uppercase `Min(` / `Max(` bypasses it and is emitted as plain
 * CSS. CSS function names are case-insensitive, so browsers evaluate it
 * identically, and scssphp normalises it back to lowercase.
 *
 * Only real function tokens are rewritten. The pattern consumes comments,
 * quoted strings and `url()` payloads first (leaving them untouched), so text
 * such as `content: "max(1, 2)"` or `url("/icons/min(icon).svg")` is preserved.
 * The lookbehind skips longer names such as `--my-max(` or `foo-min(`.
 */
const PROTECTED_OR_MATH_FUNCTION = new RegExp(
  [
    String.raw`\/\*[\s\S]*?\*\/`, // comment
    String.raw`"(?:\\[\s\S]|[^"\\])*"`, // double-quoted string
    String.raw`'(?:\\[\s\S]|[^'\\])*'`, // single-quoted string
    String.raw`[uU][rR][lL]\(\s*(?:"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|[^)]*)\s*\)`, // url(...)
    String.raw`(?<![\w-])(min|max)\(`, // min( / max( function token
  ].join('|'),
  'g',
);

export function protectCssMathFunctions(css: string): string {
  return css.replace(
    PROTECTED_OR_MATH_FUNCTION,
    (match: string, name?: string) =>
      name === undefined
        ? match
        : `${name[0].toUpperCase()}${name.slice(1)}(`,
  );
}
