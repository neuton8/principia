// Pure window-title matching for the Deck menu. No imports.

/**
 * Remove the leading run of characters that are neither Unicode letters nor
 * digits (spaces included), and trailing spaces.
 * @param {string} title
 * @returns {string}
 */
export function normalizeTitle(title) {
  return String(title ?? '').replace(/^[^\p{L}\p{N}]+/u, '').trimEnd();
}

/**
 * Indices of the window titles whose normalised form equals `title.trim()`.
 * An empty title matches nothing.
 * @param {string} title
 * @param {string[]} windowTitles
 * @returns {number[]}
 */
export function matchWindows(title, windowTitles) {
  const want = String(title ?? '').trim();
  if (!want)
    return [];
  const out = [];
  windowTitles.forEach((t, i) => {
    if (normalizeTitle(t) === want)
      out.push(i);
  });
  return out;
}

/**
 * Decide what a click on a session row does.
 * None: `{raise: null, note: 'window not found'}`. One: `{raise: i, note: ''}`.
 * n > 1: `{raise: first, note: '<n> windows share this title'}`.
 * @param {number[]} matches
 * @returns {{raise: number | null, note: string}}
 */
export function clickOutcome(matches) {
  if (matches.length === 0)
    return {raise: null, note: 'window not found'};
  if (matches.length === 1)
    return {raise: matches[0], note: ''};
  return {raise: matches[0], note: `${matches.length} windows share this title`};
}
