/**
 * principia text helpers: the Segment type and fit, shared by the band, the menu and the status row.
 */

/** A run of text with one style. */
export type Segment = { text: string; color?: string; dim?: true; bold?: true }

/** Cuts a text to `columns` cells, ending it with an ellipsis. */
export function fit(text: string, columns: number): string {
  if (columns < 2 || text.length <= columns) return text
  return `${text.slice(0, columns - 1)}…`
}
