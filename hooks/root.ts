import type { EngineInterface } from 'claude-code'

/**
 * The project root of the root rule: the nearest folder from `cwd` up holding `.git`; else the nearest
 * one, up to `$HOME` or `/` whichever comes first, holding `docs/changes/` or `docs/BACKLOG.md`; else null.
 */
export async function projectRoot($: EngineInterface, cwd: string): Promise<string | null> {
  const start = cwd.replace(/\/+$/, '') // '' stands for /
  const parent = (dir: string): string => dir.slice(0, dir.lastIndexOf('/'))

  for (let dir = start; ; dir = parent(dir)) {
    try {
      await $.fs.stat(dir + '/.git')
      return dir || '/'
    } catch {
      // not here
    }
    if (dir === '') break
  }

  let home: string | undefined
  try {
    home = (await $.env.get('HOME'))?.replace(/\/+$/, '')
  } catch {
    home = undefined
  }
  for (let dir = start; ; dir = parent(dir)) {
    try {
      await $.fs.stat(dir + '/docs/changes')
      return dir || '/'
    } catch {
      // not here
    }
    try {
      await $.fs.read(dir + '/docs/BACKLOG.md')
      return dir || '/'
    } catch {
      // not here
    }
    if (dir === '' || dir === home) return null
  }
}
