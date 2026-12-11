---
kanban-plugin: board
---

## Ideas

- [ ] **I-12** Check periodically that the learner still sees the end of the tunnel #source/user #created/2026-12-01
    If not, show where they are against the practical goal and offer to cut scope
    needs I-24: the skill's folder
- [ ] **I-13** Give every new idea an analogy, a figure and a worked example #source/user #created/2026-12-01
    Analogy before the formula; figure or interactive plot when the idea has a shape; numbers before general symbols
    needs I-24: the skill's folder
- [ ] **I-14** Define every term inside the lesson before using it #source/user #created/2026-12-01
    Pointers like "notes §7.6" are not definitions; flag steps that rely on material not yet taught
    needs I-24: the skill's folder

## Planned

## Done

- [x] **I-03** Measure context percent against the auto-compact threshold #source/user #created/2026-11-26 #plan/docs/changes/ctx-vs-autocompact
    breakdown.rawMaxTokens instead of the full window. Ref: claude-skins hooks/register.tsx
- [x] **I-04** Add a card graph and an execution gate for parallel chats #source/user #created/2026-11-30 #plan/docs/changes/idea-graph
    Cards are nodes; needs and touches arrows; backlog.sh with lock and start gate. Plan: docs/changes/idea-graph
- [x] **I-08** Allocate R-IDs and D-IDs without collisions across chats #source/user #created/2026-11-30 #plan/docs/changes/id-allocation
    Two open plans both take highest + 1 (SPEC-FORMAT, IDs)- [x] **I-09** Give a prompt to paste in a cleared context to implement the plan #source/user #created/2026-11-30 #plan/docs/changes/plan-handoff
    Today "implement the plan" runs in the same window as the grilling.
- [x] **I-06** Generate an offline HTML graph kanban with /ideas graph #source/user #created/2026-11-30 #plan/docs/changes/board-graph
    Columns by dependency depth (longest path), barycenter order, status symbols, click to focus upstream and downstream, done hidden by default, labels on hover. No library; fallback @dagrejs/dagre 48 KB MIT. Generated, ignored, never committed
    needs I-04: the needs and touches format
- [x] **I-15** Make the register.tsx guard check intent instead of a pinned commit #source/user #created/2026-12-01 #plan/docs/changes/hook-guard-intent
- [x] **I-16** Review the plugin and cut the parts that go unused #source/user #created/2026-12-01 #plan/docs/changes/unused-cleanup
- [x] **I-17** Add a desk that lists every open Claude Code session and flags the ones waiting for an answer #source/user #created/2026-12-02 #plan/docs/changes/session-deck
- [x] **I-18** Rename the Claude session to recall the card it grills or executes #source/user #created/2026-12-03 #plan/docs/changes/session-card-title
- [x] **I-19** Write plan paths relative to the repo root #source/user #created/2026-12-05 #plan/docs/changes/relative-plan-paths
- [x] **I-20** Ask to approve the plan, not to implement it, before giving the fresh-window line #source/user #created/2026-12-06 #plan/docs/changes/approve-phrase
    Today the planning window asks to say "implement the plan", which only approves it and prints the line to paste after /clear.
- [x] **I-10** Rename /ideas to a name that recalls Newton and the Principia #source/user #created/2026-12-01 #plan/docs/changes/ideas-rename
- [x] **I-24** Rename the learning vocabulary to Lectures #source/user #created/2026-12-07 #plan/docs/changes/lectures-vocabulary
    The mission, the learning record and the other files of /learning
    needs I-10: the command names and the Newton naming map
- [x] **I-26** Keep plan folders from crowding docs/changes and from landing in stray folders #source/user #created/2026-12-07 #plan/docs/changes/archive/2026-12-07-change-layout
- [x] **I-21** Rename the constitution vocabulary to Laws #source/user #created/2026-12-07 #plan/docs/changes/archive/2026-12-07-laws-vocabulary
    The AGENTS.md section and its detect line, CONSTITUTION-FORMAT.md, the constitution check, the plans' constitution: field
    needs I-10: the command names and the Newton naming map
    needs I-24: the plain-English naming rule
- [x] **I-22** Rename the spec vocabulary to Definitions #source/user #created/2026-12-07 #plan/docs/changes/archive/2026-12-07-definitions-folder
    docs/SPEC.md, SPEC-FORMAT.md, the spec delta, the living spec
    needs I-10: the command names and the Newton naming map
    needs I-24: the plain-English naming rule
- [x] **I-23** Rename the backlog vocabulary to Propositions #source/user #created/2026-12-07 #plan/docs/changes/archive/2026-12-08-propositions-folder
    docs/BACKLOG.md, the Ideas column, the word card, the I-NN IDs
    needs I-10: the command names and the Newton naming map
    needs I-24: the plain-English naming rule
- [x] **I-11** Offer an applied track at the /learning mission interview #source/user #created/2026-12-01 #plan/docs/changes/archive/2026-12-11-applied-track
    Start from a tool or computation on the learner's own problem and data, show results, teach theory on demand to understand and defend each number, instead of a theory-first arc.
    needs I-24: the skill's folder

## Dropped

- [ ] **I-01** Draw ctx, 5h and 7d usage as rings in the status line #source/user #created/2026-11-26
    Animated SVG rings in Desktop, cells in the terminal. Ref: hellosverre/claude-skins hooks/svg-usage.ts
    Dropped 2026-11-26: rings need SVG, which only Desktop draws; useless in the CLI
- [ ] **I-05** Build the first card graph with /ideas map #source/user #created/2026-11-30
    Reads README, spec, open plans and board; short interview; proposes cards and needs in one message; adopts plans with no card; writes only what the user confirms; re-runnable
    needs I-04: the needs and touches format and backlog.sh
    Dropped 2026-12-01: covered by the /ideas session and the card /grill adds to every plan since I-04
- [ ] **I-02** Add a Compact button that runs /compact, nudging from 70% context #source/user #created/2026-11-26
    Hidden while Claude works or is compacting. Ref: claude-skins hooks/register.tsx
    Dropped 2026-12-01: solved by lowering the auto-compact window to 400k
- [ ] **I-07** Add an opt-in plan-branches principle with a worktree per plan #source/user #created/2026-11-30
    Branch plan/<slug> in .claude/worktrees/plan-<slug>; agents commit and merge master on their branch and re-run tests; the user lands a squash-merge; board written only in the main folder and committed alone by backlog.sh (docs/changes/idea-graph/tree.md, branch C1)
    needs I-04: backlog.sh and the start gate
    Dropped 2026-12-01: not needed now: no project runs parallel executions; claude -w covers the occasional case
- [ ] **I-25** Rename the progress band vocabulary to Momentum #source/user #created/2026-12-07
    The plan band, the progressPanel setting, hooks/progress, its toasts and the status-row text
    needs I-10: the command names and the Newton naming map
    needs I-24: the plain-English naming rule
    Dropped 2026-12-11: covered by I-24's rule: only commands carry Newton's names, and /momentum already does
- [ ] **I-27** Analyze the whole plan at the end of execution and retry failed steps #source/user #created/2026-12-11
    Done by Claude's main window.
    Dropped 2026-12-11: not necessary anymore
