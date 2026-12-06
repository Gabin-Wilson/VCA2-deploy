/**
 * Removes every trailing character found in `chars`, without a regular
 * expression: an end-anchored repeated class (`/\/+$/`) backtracks in
 * quadratic time on long runs that are not at the end.
 *
 * @param value - Text to trim.
 * @param chars - Characters to strip, each one taken individually.
 * @returns `value` without its trailing run of `chars`.
 *
 * @example
 * trimTrailingChars("https://app.example//", "/"); // "https://app.example"
 */
export function trimTrailingChars(value: string, chars: string): string {
  let end = value.length;
  while (end > 0 && chars.includes(value[end - 1])) end--;
  return value.slice(0, end);
}
