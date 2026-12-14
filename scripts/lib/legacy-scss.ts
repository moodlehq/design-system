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
 * The lookbehind skips longer names such as `--my-max(` or `foo-min(`.
 */
const SASS_MATH_FUNCTION = /(?<![\w-])(min|max)\(/g;

export function protectCssMathFunctions(css: string): string {
  return css.replace(
    SASS_MATH_FUNCTION,
    (_match, name: string) => `${name[0].toUpperCase()}${name.slice(1)}(`,
  );
}
