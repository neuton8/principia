import { atom, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

/**
 * principia menu: its pane's identity and the one way to open or close it.
 *
 * - toggleMenu closes the pane when it is shown, otherwise opens it focused; menuOpen follows.
 */

// Declared here, not imported: the engine's scan accepts only a $.state reference written in this file.
const menuOpen = atom({ plugin: 'principia', key: 'menuOpen' } as const, false, { shape: 'menu-open-1' })

/** The menu pane's id. */
export const MENU_ID = 'principia-menu'
/** The menu pane's title. */
export const MENU_TITLE = 'principia'
/** The dock width the menu asks for, in columns. */
export const MENU_COLUMNS = 56
/** The rows the menu asks for. */
export const MENU_ROWS = 24

export async function toggleMenu($: EngineInterface): Promise<void> {
  if ((await $.ui.panes()).some(p => p.id === MENU_ID && p.isShown)) {
    await $.ui.close({ id: MENU_ID })
    await update($, menuOpen, () => false)
    return
  }
  await $.ui.open({ id: MENU_ID, title: MENU_TITLE, columns: MENU_COLUMNS, rows: MENU_ROWS, focus: true, closeOnEscape: true })
  await update($, menuOpen, () => true)
}
