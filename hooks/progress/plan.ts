/** Parses a principia plan (tasks, agents, models, execution waves) and tolerates the deviations real plans show. */

import type { ParsedPlan, PlanTask, PlanWave } from '../../types'

/** A task heading: `### T<n>: <title>`. */
const TASK_HEADING = /^### (T\d+):(.*)$/

/** The plan title line: `# Plan: <title>`. */
const PLAN_TITLE = /^# Plan:(.*)$/

/** The waves section heading. */
const WAVES_HEADING = /^## Execution waves\s*$/i

/** A bullet naming a task's agent or model: `- **Agent**: <value>`. */
const FIELD_BULLET = /^-\s+\*\*(Agent|Model)\*\*:(.*)$/

/** A plan under `docs/changes/<folder>/plan.md`. */
const CHANGE_PLAN_PATH = /\/docs\/changes\/([^/]+)\/plan\.md$/

/** A status line in the text, for a plan with no frontmatter: `Status: approved`, `**Status**: Done (date)`, `> Status: proposed`. */
const STATUS_LINE = /^\s*(?:>\s*)?\**status\**\s*:\**\s*([A-Za-z]+)/i

/** A Markdown table separator row such as `| --- | :-: |`. */
const TABLE_SEPARATOR = /^[\s|:-]+$/

/** The `key: value` lines of the frontmatter, or an empty map when the text has none. */
function parseFrontmatter(lines: string[]): Map<string, string> {
  const fields = new Map<string, string>()
  if (lines[0]?.trim() !== '---') return fields
  for (const line of lines.slice(1)) {
    if (line.trim() === '---') break
    const match = /^([A-Za-z_-]+):\s*(.*)$/.exec(line)
    if (!match) continue
    fields.set((match[1] ?? '').toLowerCase(), (match[2] ?? '').trim().replace(/^(['"])(.*)\1$/, '$2'))
  }
  return fields
}

/**
 * The status a plan with no frontmatter states in its text: the first word of the first `Status:`
 * line above the first `## ` section, lower-cased; '' when there is none. A status line further
 * down belongs to something else (an options block, a decision), never to the plan.
 */
function parseStatusLine(lines: string[]): string {
  for (const line of lines) {
    if (line.startsWith('## ')) break
    const match = STATUS_LINE.exec(line)
    if (match) return (match[1] ?? '').toLowerCase()
  }
  return ''
}

function parseTasks(lines: string[]): PlanTask[] {
  const tasks: PlanTask[] = []
  let current: PlanTask | null = null
  for (const line of lines) {
    const heading = TASK_HEADING.exec(line)
    if (heading) {
      const task: PlanTask = { id: heading[1] ?? '', title: (heading[2] ?? '').trim() }
      tasks.push(task)
      current = task
      continue
    }
    if (line.startsWith('## ') || line.startsWith('### ')) {
      current = null
      continue
    }
    if (!current) continue
    const field = FIELD_BULLET.exec(line)
    if (!field) continue
    const value = (field[2] ?? '').trim().split(/\s+/)[0]
    if (!value) continue
    if (field[1] === 'Agent') current.agent = value
    else current.model = value
  }
  return tasks
}

/**
 * The rows of the first table under `## Execution waves`; the table ends at the first non-table line.
 * A row that names no task (a step the orchestrator runs itself, such as creating the branch or a
 * tuning session) is left out: the pane tracks tasks, and such a wave would show `0/0` for ever.
 */
function parseWaves(lines: string[]): PlanWave[] {
  const waves: PlanWave[] = []
  const start = lines.findIndex(line => WAVES_HEADING.test(line))
  if (start === -1) return waves
  let inTable = false
  for (const raw of lines.slice(start + 1)) {
    const line = raw.trim()
    if (line.startsWith('## ')) break
    if (!line.startsWith('|')) {
      if (inTable) break
      continue
    }
    inTable = true
    if (TABLE_SEPARATOR.test(line)) continue
    const cells = line.replace(/^\|/, '').replace(/\|$/, '').split('|').map(cell => cell.trim())
    const label = cells[0] ?? ''
    if (label.toLowerCase() === 'wave') continue
    const taskIds = cells[1]?.match(/T\d+/g) ?? []
    if (taskIds.length > 0) waves.push({ label, taskIds })
  }
  return waves
}

export function parsePlan(text: string, path: string): ParsedPlan | null {
  const lines = text.replace(/\r\n/g, '\n').split('\n')
  const tasks = parseTasks(lines)
  if (tasks.length === 0) return null

  const frontmatter = parseFrontmatter(lines)
  const slug =
    frontmatter.get('slug') ||
    CHANGE_PLAN_PATH.exec(path)?.[1] ||
    (path.split('/').pop() ?? '').replace(/\.md$/, '')

  const titleLine = lines.find(line => PLAN_TITLE.test(line))
  const headingLine = lines.find(line => line.startsWith('# '))
  const title =
    (titleLine ? PLAN_TITLE.exec(titleLine)?.[1]?.trim() : headingLine?.slice(2).trim()) || slug

  const waves = parseWaves(lines)
  const scheduled = new Set(waves.flatMap(wave => wave.taskIds))
  const unscheduled = tasks.map(task => task.id).filter(id => !scheduled.has(id))
  if (unscheduled.length > 0) waves.push({ label: 'unscheduled', taskIds: unscheduled })

  return {
    path,
    slug,
    title,
    status: frontmatter.get('status') ?? parseStatusLine(lines),
    tasks,
    waves,
  }
}
