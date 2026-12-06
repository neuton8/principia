import type { Register } from 'claude-code'

import { registerMenu } from './menu'
import { registerProgress } from './progress'
import { registerStatusLine } from './statusline'
import { registerTitle } from './title'

/**
 * principia: Opus plans, orchestrates and reviews; weaker executors run approved plans.
 *
 * Five hooks:
 * - prompt.compose: appends the short, always-on orchestration rule to the system prompt.
 * - prompt.section memory: appends the memory rule to the engine's auto-memory section, so memory keeps
 *   only durable guidance on how to work with the user.
 * - agent.spawn: gives generic subagents (general-purpose, claude) the configured
 *   executor model when the call named no model.
 * - tool.call ExitPlanMode: at the moment a plan is approved, tells the model to hand off:
 *   save the plan, dispatch nothing, end with the line to paste after /clear.
 * - session.start: sets PRINCIPIA_ROOT to the plugin's folder ($.plugin.root), so a plan calls
 *   principia's scripts by a path that holds no home folder and always names the loaded version.
 * Plus, unless progressPanel is 'off', the plan band above the prompt (hooks/progress/).
 * Plus, unless statusLine is 'off', the status row (hooks/statusline/) and the /principia menu (hooks/menu/).
 * Plus, always, the session title hooks (hooks/title/): name the session after the card it grills or executes.
 */

const SECTION_ID = 'principia:orchestration'

const ORCHESTRATION = `# Orchestration (principia)
Planning and execution run in separate windows.
- In the window that wrote or approved a plan (/grill, /specify, ExitPlanMode), "approve the plan" or "implement the plan" executes nothing: set \`status: approved\` in the plan file, then end your reply with "Run /clear, then paste:" and \`implement docs/changes/<slug>/plan.md\` alone in a code block. "implement here" executes in that window instead.
- Execute only a plan whose status is \`approved\`. Refuse a \`draft\` (point to \`/grill I-NN\` or \`/grill <path>\`) and a \`done\` or archived plan, in one line. "implement the plan" with no path and no plan in this conversation: name the newest approved plan under docs/changes/ and wait for yes.
When you execute, you are the orchestrator, not the implementer:
- Run the plan's wave 0 first.
- Send each task to the \`principia:executor\` agent (Sonnet). Send mechanical tasks (renames, boilerplate, moving text) to \`principia:executor-fast\` (Haiku). Pass \`model: "opus"\` only for a task the plan marks as hard.
- Make every executor prompt self-contained: absolute paths, acceptance criteria, the verify command, and what not to touch.
- Start each executor's Agent description with its task ID, e.g. \`T3: add parser\`.
- Launch independent tasks in parallel in one message; run dependent tasks in waves.
- Review each result against its acceptance criteria and re-run its verify command yourself; a report is not evidence. After 2 failed attempts at a task, run it again with \`model: "opus"\`.
- Do only trivial edits, integration and the final verification yourself.
- Finish with the plan's Closing section when it has one.
If you are an executor subagent, ignore this section.`

const REMINDER =
  'principia: the plan is approved. Do not execute it in this window and dispatch nothing. ' +
  'If it is not in docs/changes/<slug>/plan.md yet, write it there now: a /grill plan as /grill says; ' +
  'any other plan verbatim, under frontmatter status: approved, slug (a short dash-case name from its title, unused under docs/changes/) and created (today). ' +
  'Make sure its status is approved, then end your reply with "Run /clear, then paste:" and ' +
  '`implement docs/changes/<slug>/plan.md` alone in a code block. ' +
  'If the user then says "implement here", execute it in this window as the orchestration section says.'

/** Appended to the engine's auto-memory section: memory keeps only durable guidance on how to work with the user. */
const MEMORY_RULE = `## Memory rule (principia)
This narrows the rules above: save only guidance on how to work with the user that will matter in an unrelated future task. Never use the \`project\` or \`reference\` types.
- Holds in every project: propose it for ~/.claude/CLAUDE.md; write it only on the user's yes. Holds here only: this memory.
- Facts about the project (choices, settings, paths, values): propose them for the repo's README or AGENTS.md.
- No dates, stories or file names in a memory. Update a memory rather than add one.
- Asked to remember something: route it the same way and say why; if the user still wants memory, save it there.`

/** Agent types that carry no model of their own and would otherwise inherit the parent's. */
const GENERIC_AGENTS = new Set(['general-purpose', 'claude'])

const EXECUTOR_MODELS = new Set(['sonnet', 'haiku', 'off'])

export const register: Register = (on, options) => {
  const configured = options.executorModel
  const executorModel =
    typeof configured === 'string' && EXECUTOR_MODELS.has(configured) ? configured : 'sonnet'

  on('prompt.compose', async ($, e, next) => {
    const composed = await next(e)

    // An in-process teammate renders its lead's prompt; it is a worker, not the orchestrator.
    if (e.traits.includes('teammate')) return composed
    if (composed.sections.some(s => s.id === SECTION_ID)) return composed

    return {
      ...composed,
      sections: [...composed.sections, { id: SECTION_ID, text: ORCHESTRATION, scope: 'session' as const }],
    }
  })

  on('prompt.section', { name: 'memory' }, async ($, e, next) => {
    const core = await next(e)

    // Core leaves the section out when auto memory is off: then there is nothing to narrow.
    if (core.text === null) return core

    return { ...core, text: `${core.text}\n\n${MEMORY_RULE}` }
  }).catch(($, e, next) => next(e)) // a failure here leaves the engine's memory section as it was

  on('agent.spawn', ($, e, next) => {
    if (
      executorModel === 'off' ||
      e.fork ||
      e.model ||
      e.isTeammate ||
      e.workflow ||
      e.resume ||
      !GENERIC_AGENTS.has(e.subagentType)
    ) {
      return next(e)
    }

    return next({ ...e, model: executorModel })
  }).catch(($, e, next) => next(e)) // a failure here never blocks a spawn

  on('tool.call', { tool: 'ExitPlanMode' }, async ($, e, next) => {
    const ran = await next(e)

    // Only the main thread orchestrates; a rejected or errored plan gets nothing.
    if (e.agentId || ran.deny !== undefined || ran.isError) return ran
    if (ran.result?.awaitingLeaderApproval) return ran

    return { ...ran, context: [...(ran.context ?? []), REMINDER] }
  }).catch(($, e, next) => next(e)) // a failure here never blocks plan approval

  // Plans call principia's scripts as "${PRINCIPIA_ROOT:?principia is not loaded}/skills/...":
  // every Bash command of the session, executors included, inherits this variable.
  // A matcher, because the plan band already hooks session.start without one.
  on('session.start', { cwd: /.*/ }, async ($, e, next) => {
    try {
      await $.env.set('PRINCIPIA_ROOT', $.plugin.root)
    } catch {
      // No variable: a plan's gate then stops with "principia is not loaded".
    }
    return next(e) // always passed on, so the band, row, menu and title still start
  }).catch(($, e, next) => next(e)) // a failure here never blocks the session

  registerProgress(on, options)
  registerStatusLine(on, options)
  registerMenu(on, options)
  registerTitle(on, options)
}
