/** principia's plan progress: the values it keeps in $.state, and the shapes its pure modules share. */

export type DotState = 'pending' | 'running' | 'done' | 'blocked' | 'failed' | 'killed'
export type ReportStatus = 'DONE' | 'BLOCKED' | 'FAILED'
export type AlertKind = 'blocked' | 'failed' | 'killed' | 'opus-retry' | 'slow'

export type PlanTask = { id: string; title: string; agent?: string; model?: string }
export type PlanWave = { label: string; taskIds: string[] }
export type ParsedPlan = {
  path: string
  slug: string
  title: string
  status: string
  tasks: PlanTask[]
  waves: PlanWave[]
}

export type ToolActivity = { toolUseId: string; tool: string; summary: string; isDone: boolean; isError: boolean }
export type AgentDot = {
  agentId: string
  taskId?: string
  description: string
  agentType: string
  model: string
  state: Exclude<DotState, 'pending'>
  startedAt: number
  endedAt?: number
  statusLine?: ReportStatus
  reason?: string
  activity: ToolActivity[]
  alerted: AlertKind[]
}

export type SpawnFacts = { agentId: string; description: string; agentType: string; model: string }
export type EndFacts = {
  agentId: string
  reason: 'answer' | 'aborted' | 'refusal' | 'error'
  answer: string
  model?: string
}
export type AgentListEntry = {
  id: string
  description: string
  type: string
  status: 'pending' | 'running' | 'waiting' | 'idle' | 'completed' | 'failed' | 'killed'
}

/** A rate-limit window as the row shows it: whole-window percent used and when it resets (ms since epoch). */
export type LimitReading = { percent: number; resetsAt?: number }

/** What the status row shows, refreshed from $.session after each main-loop response. */
export type StatusSnapshot = {
  model: string        // raw id from $.session.model(), e.g. 'claude-opus-5-5'
  folder: string       // basename of $.session.cwd()
  branch: string       // `git branch --show-current`, '' when not a repo
  ctxPercent: number   // contextPercent(usage.context): tokens over the auto-compact threshold, else the breakdown's percentage, else usage.context.percent, else 0
  fiveHour?: LimitReading  // rateLimits kind 'five_hour'
  sevenDay?: LimitReading  // rateLimits kind 'seven_day'
}

export type MenuTab = 'progress' | 'general' | 'settings'

/** The /config rows the General tab draws as chips. */
export type MenuChoices = { modelValue: string; modelOptions: string[]; modeValue: string; modeOptions: string[] }

declare module 'claude-code' {
  interface PluginState {
    principia: {
      plan: Shaped<ParsedPlan | null>
      agents: Shaped<AgentDot[]>
      bandHidden: Shaped<string | null>
      bandOffset: Shaped<number>
      bandAlerts: Shaped<string[]>
      now: Shaped<number>
      status: Shaped<StatusSnapshot | null>
      clock: Shaped<number>
      mode: Shaped<string | null>
      effort: Shaped<string | null>
      menuTab: Shaped<MenuTab>
      menuOpen: Shaped<boolean>
      choices: Shaped<MenuChoices | null>
      newline: Shaped<boolean | null>
      terminalOk: Shaped<boolean>
      titlePending: Shaped<string | null>
      titleGrill: Shaped<boolean>
    }
  }
}
