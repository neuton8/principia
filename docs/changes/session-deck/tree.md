# Tree of Thought: how the GNOME session deck gets and serves session state

**Mode**: inline

Settled before branching: a GNOME Shell 49 extension (Wayland), installed locally from principia, starts at login; a top-bar icon with the count of sessions that need the user; a popup deck listing every Claude Code session (title, folder, state, time in state, preview); a click on a row raises that session's window; notifications after 10 s in `waiting` and 60 s in `idle`, one per change, click raises the window. Linux/GNOME only, any terminal.

Facts every branch shares (checked on the user's machine, Claude Code 2.1.335):

- `claude agents --json` lists interactive and background sessions: `pid`, `cwd`, `kind`, `sessionId`, `name`, `status` (`busy` | `waiting` | `idle`), `waitingFor` (`permission prompt`, `input needed`, `sandbox request`, `worker request`, `dialog open`). One run costs ~0.2 s CPU and ~130 MB RSS.
- It reads `~/.claude/sessions/<pid>.json`, which also carries `statusUpdatedAt` (ms) and `procStart` (field 22 of `/proc/<pid>/stat`).
- The window title Claude Code sets is a status glyph (`✳` idle, `◐` busy) plus the session title: the last `{"type":"custom-title","customTitle"}` record of the transcript, else the last `{"type":"ai-title","aiTitle"}`. Transcript: `~/.claude/projects/*/<sessionId>.jsonl`.
- In the extension: `Main.activateWindow(metaWindow)` raises any window on Wayland; `MessageTray.Notification` has an `activated` signal; a new or updated extension loads only after a logout on Wayland.

## Rubric

| Criterion | Weight |
| --- | --- |
| R1 Top-bar count; every session listed with state and time in state | 3 |
| R2 Click a row: that window comes to the front | 3 |
| R3 Notifications: 10 s waiting, 60 s idle, one per change, click raises the window | 3 |
| R4 Starts at login; nothing to install beyond principia and its install command | 3 |
| R5 Preview: Claude's last text or the pending question | 2 |
| R6 Any terminal, any GNOME Linux PC | 2 |
| R7 Light: near-zero CPU when nothing changes; no model tokens | 2 |
| R8 Survives Claude Code changes (the session list is a research preview) | 2 |
| Risk (3 = lowest) | 2 |
| Cost (3 = smallest) | 2 |

## Branches

### Branch A: poll the official command

**Approach**: The extension runs `claude agents --json` every 3 s with `Gio.Subprocess` (async, cancellable) and diffs the result against the previous snapshot. Time in state counts from the first poll that saw the state. Titles and previews come from the transcript tail. Notifications and window raising run in the shell.
**Steps**: 1. Pure modules: parse `--json`, diff snapshots, notification rule with an injected clock. 2. Transcript tail reader (title, preview). 3. Title normaliser and window matcher. 4. Panel indicator and popup rows. 5. MessageTray source. 6. Poll timer removed in `disable()`. 7. Install script. 8. gjs unit tests for the pure modules.
**Reuses**: `claude agents --json`, documented "for scripts".
**Risks**: CPU and memory cost of a 130 MB process every 3 s (high, med; slower polling hurts the 10 s rule); time in state resets on every shell restart (high, low); `--json` changes shape in the research preview (low, high; defensive parsing).
**Cost**: S. One data path.
**Gives up**: lightness and true time in state.
**Best when**: the session files disappear or change often, and the documented interface is the only stable one.

### Branch B: watch Claude Code's session files

**Approach**: The extension watches `~/.claude/sessions/` with `Gio.FileMonitor` and re-reads a file when it changes. A session is live when `/proc/<pid>/stat` field 22 equals its `procStart`, which drops stale files after a crash and survives PID reuse. `statusUpdatedAt` gives the true time in state. Once a minute it runs `claude agents --json` as a cross-check: when the two disagree on the live set, or a file has an unknown shape, it switches to polling `--json` every 5 s until a later check agrees.
**Steps**: 1. Pure modules: parse a session file, liveness check, merge with `--json`, notification rule with an injected clock. 2. Transcript tail reader. 3. Title normaliser and window matcher. 4. Directory monitor plus 60 s cross-check timer. 5. Panel indicator and popup rows. 6. MessageTray source. 7. Install script. 8. gjs unit tests with fixture files.
**Reuses**: the files Claude Code itself writes; `claude agents --json` as the fallback.
**Risks**: the undocumented file format changes (med, med; the cross-check detects it and falls back); a file monitor misses an atomic rename (low, med; the 60 s check repairs it); more code paths than A (high, low).
**Cost**: S to M. Two data paths behind one interface.
**Gives up**: some simplicity.
**Best when**: the deck runs all day on a laptop and must react at once.

### Branch C: principia publishes the feed

**Approach**: principia's mod in each session derives its own state from hooks (`turn.complete`, `tool.check`, Notification, the AskUserQuestion render) and writes `~/.cache/principia/deck/<sessionId>.json` with the exact question text and the title. The extension watches that directory.
**Steps**: 1. Mod: state machine over hooks. 2. Mod: writer and cleanup on `session.end`. 3. Extension: directory monitor and liveness. 4. Indicator, rows, notifications. 5. Tests in two runtimes.
**Reuses**: `hooks/register.tsx` and the feature-folder layout.
**Risks**: re-deriving a state Claude Code already computes, with gaps (high, high); mod API churn per build (med, med); sessions without principia are invisible (med, med).
**Cost**: M to L. Code in two runtimes.
**Gives up**: sessions without principia, and a single source of truth.
**Best when**: Claude Code stopped exposing session state.

### Branch D: a separate deck window

**Approach**: A GJS GTK4/Adwaita app shows the deck in a real window with search and large previews, using B's data path. A thin extension keeps the top-bar icon and the notifications and raises windows on request over D-Bus. The extension launches the app.
**Steps**: 1. App: data path from B. 2. App: Adwaita list window. 3. D-Bus interface between app and extension. 4. Extension: icon, notifications, raise. 5. Launch and lifecycle. 6. Install of both pieces plus a .desktop file.
**Reuses**: B's modules.
**Risks**: two processes and their lifecycle (med, med); IPC failures (med, med); a 50–80 MB GTK process always running (high, low).
**Cost**: L.
**Gives up**: one-piece simplicity and lightness.
**Best when**: the deck outgrows a popup menu (search over dozens of sessions).

## Scores

| Criterion (weight) | A | B | C | D |
| --- | --- | --- | --- | --- |
| R1 list, state, time (3) | 2 | 3 | 2 | 3 |
| R2 raise window (3) | 2 | 2 | 2 | 2 |
| R3 notification rule (3) | 3 | 3 | 2 | 3 |
| R4 login, no extra install (3) | 3 | 3 | 3 | 2 |
| R5 preview (2) | 3 | 3 | 3 | 3 |
| R6 any terminal, any GNOME PC (2) | 3 | 3 | 2 | 3 |
| R7 light (2) | 1 | 3 | 3 | 2 |
| R8 survives Claude Code changes (2) | 3 | 2 | 2 | 2 |
| Risk (2) | 2 | 2 | 1 | 1 |
| Cost (2) | 3 | 2 | 1 | 1 |
| **Weighted total** | **60** | **63** | **51** | **54** |

R2 is 2 in every branch: title matching cannot tell apart two windows with the same title (for example two fresh sessions before Claude names them).

## Pruned

- C: dominated by B, which scores at least as well on every row and better on R1, R3, R6, risk and cost.
- D: dominated by B, which scores at least as well on every row and better on R4, R7, risk and cost.

## Expansions

Pre-mortem on the common riskiest step, raising the right window ("six months later the click raised the wrong window or none: why?"):

- Claude Code changed the title format or glyphs: normalise by dropping any leading non-letter run and whitespace; on no match the row says "window not found" instead of raising a wrong one.
- Two windows share a title: raise the first match and mark the row "2 windows share this title".
- A terminal multiplexer (tmux) or a terminal profile overrides the title: out of scope; the row says "window not found".

## Recommendation

**B with A as its fallback (B+A)**. B wins on the must-have rows plus lightness (R7) and true time in state (R1), and its cross-check makes A's documented command the safety net, which closes B's main weakness (R8). A and B are a near-tie (60 vs 63, within 10%): choose A instead if you value one simple code path over a deck that reacts at once and costs nothing between changes.

## Choice

**B+A**, picked by the user: watch `~/.claude/sessions/` for instant, near-free updates and true time in state, with `claude agents --json` as the once-a-minute cross-check and the polling fallback.
