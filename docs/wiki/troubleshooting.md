# Troubleshooting

[Home](./README.md) · [Commands](./commands.md) · [Pipelines](./pipelines.md) · [Concepts](./concepts.md)

| Symptom | Cause | What to do |
| --- | --- | --- |
| `/grill` runs in classic mode in a project that has a spec | SDD mode needs **both** a `## Constitution (v` line in `AGENTS.md` and `docs/SPEC.md` | Check with `grep -n '^## Constitution (v' AGENTS.md; ls docs/SPEC.md`. Run the missing command (`/constitution adopt` or `/specify`). |
| After `/specify adopt`, no test cites an R-ID | Existing tests do not cite R-IDs yet | Run the tag-tests plan: `implement docs/changes/tag-tests/plan.md`. |
| The apply-delta task stops with BLOCKED: "Was line not found" | Another change edited the same requirement since the plan was written, or someone reworded the spec by hand | Read the current line in `docs/spec/<area>.md`. Ask Claude to update the plan's Was line (and the Now line if it still applies), then re-run the task. Never let it overwrite. |
| An executor stops with BLOCKED and names an R-ID, an equation or a test | Its change would contradict the contract (drift) | Decide: the code is wrong (re-run the task with more detail) or the contract is wrong (revise the theory doc, or `/grill` a MODIFIED line). |
| The plan is blocked by a MUST rule | The Constitution check failed | `/constitution amend …`, or grant an exception explicitly (recorded as a D-entry). See [Pipelines 8](./pipelines.md#8-a-plan-breaks-a-must-rule). |
| "Re-run the Constitution check" before implementing | `AGENTS.md` was amended after the plan was written (its `constitution:` is older) | Let it re-run; if a MUST now fails, see the row above. |
| Code cites a **Draft** theory doc | Equations came from `/specify adopt` or a revision and were never approved | `/grill approve docs/theory/<topic>.md`. See [Pipelines 15](./pipelines.md#15-approving-a-draft-theory-doc). |
| A theory doc stays Draft | A source backing an equation is only in the to-download file | Download the PDF into the papers folder with the name the doc gives, then continue the theory step. |
| A constitution Check fails on prose, e.g. C-01 hits a Markdown line that starts with "pytest" | The Check's pattern is too broad | `/constitution amend` the Check: exclude the file with a pathspec (`':!docs/PLANNING_TEMPLATE.md'`) or tighten the pattern. |
| A TRIVIAL edit turned out to change behaviour | The criteria were misjudged | Claude stops and moves it up to SMALL; the plan then adds a test. |
| `/grill` proposed a lane you disagree with | — | Pick another lane in the dialog. A lighter lane than the criteria allow gets one warning, then your choice stands. Any time later: "make it FEATURE". |
| `/grill` ran no web research | Web research was unchecked under Extras, or the request said "no extras" | Say "research it" during the interview; the State-of-the-art agent runs then. Next time, check Web research. |
| `/grill` asks the Extras checkboxes on every FEATURE request | That is the default | Settle the steps in the request: `/grill <request>, no extras` or `/grill <request>, only tree of thought`. |
| `/grill` offers no `Parallel on <tool>` option for Tree of Thought | No external orchestrator (a tool for a non-Claude model) is available in the session | Choose Inline or Parallel on Claude subagents, or connect an orchestrator (an MCP server or CLI for another model) and name it in your reply. |
| Leftover `tot/*` branches or worktrees | A Tree of Thought prototype run stopped before its cleanup or Closing | `git worktree list` and `git branch --list 'tot/*'`; then `git worktree remove <path>` and `git branch -D <branch>` for each one you no longer need. |
| A change folder has `status: done` but sits outside `archive/` | Closing stopped before the archive step | `mkdir -p docs/changes/archive && mv docs/changes/<slug> docs/changes/archive/<date>-<slug>` and include it in the commit. |
| `/specify split` refuses to start | `docs/SPEC.md` has uncommitted changes | Commit it first. |
| `/specify` only prints a status | The spec already has R-IDs; requirements change only through `/grill` | `/grill <request>`, or `/specify split` if it is long. |
| A command does not show up when Claude lists its skills | By design: every principia command has `disable-model-invocation: true` | Type it yourself; Claude can never start it. |
| `principia:executor` is not offered as an agent type | The plugin was not reloaded, or failed to load | `/reload-plugins`, then `claude plugin list` (is `principia@principia` enabled?) and `claude plugin validate <plugin folder>`. Until fixed, Claude can use `general-purpose` agents with the model pinned and the executor rules pasted in. |
| An edit to the plugin has no effect | The session still has the old version, or the plugin was installed from GitHub (a copy) | Installed from a local folder: `/reload-plugins`. Installed from GitHub: push, then `claude plugin marketplace update principia` and `/reload-plugins`. |
| Subagents run on Opus | `executorModel` is `off`, or the agent was a fork, a named agent type, or had an explicit model | Check `/config` → principia → `executorModel`. |
| The principia status row does not show | Another mod, such as extra-mods, owns the row and takes precedence while it is enabled | Disable that mod (`/plugin`, then `/reload-plugins`), or set principia's `statusLine` to `off` in `/config` to keep the other one. |
| Shift+Enter still sends the prompt | Terminals such as Terminator, GNOME Terminal and Konsole send the same key for Enter and Shift+Enter, so the keybinding never sees it | Use Ctrl+J, or `\` then Enter, or a terminal with the kitty keyboard protocol (kitty, Ghostty, WezTerm, iTerm2). `/terminal-setup` covers VS Code, Alacritty and Zed. |
| The deck icon does not appear after `install.sh` | On Wayland, GNOME Shell loads a new or updated extension only at login | Log out and back in. Check with `gnome-extensions info principia-deck@neuton8.github.io` (State: ACTIVE). |
| A deck row says `window not found` | No window carries the session's title: a background session, a VS Code or Desktop session, or a terminal (tmux) that sets its own title | Switch to it by hand; the other rows still work. |
| A deck row says `2 windows share this title` | Two sessions have the same title, often two new sessions before Claude names them | Rename one with `/rename`; the click then finds the right window. |
| A `Session renamed to: I-NN grill: …` line appears during `/grill` | A free-text `/grill` created its card, and principia names the session after it | Nothing to do; `/rename <name>` to choose another name. |
| Your own session name was replaced by `I-NN grill: …` or `I-NN exec: …` | `/grill I-NN`, `/grill <plan path>` and the pasted `implement …/plan.md` always rename the session | `/rename <name>` afterwards; nothing renames it again until the next of those prompts. |
| `install.sh` refuses to run from `.../plugins/cache/...` | That copy is replaced on each principia update, which would break the link | Run `~/.claude/plugins/marketplaces/principia/deck/install.sh` or the one in your clone. |
