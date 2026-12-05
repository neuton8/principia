---
status: done
slug: session-deck
created: 2026-12-03
lane: feature
mode: classic
extras: [web-research, tree-of-thought]
card: I-17
---

# Plan: Principia Deck, a GNOME top-bar deck for every Claude Code session

## Context

The user runs 4 to 5 Claude Code sessions at once, each in its own Terminator window on Ubuntu (GNOME 49, Wayland). The windows pile up, and while the user works in one window another session waits for an answer (a permission prompt, a question, or a finished turn) and is forgotten. Claude Code's own agent view does not help: it lists only background sessions and its alerts do not reach Terminator. This change adds a GNOME Shell extension, Principia Deck, shipped in principia's repo and installed with one script. Its top-bar icon counts the sessions that need the user, its menu lists every session with state, time and a preview, a click raises that session's window, and a notification fires after 10 s waiting or 60 s idle. It reads the state Claude Code already keeps: it watches `~/.claude/sessions/` and cross-checks once a minute with `claude agents --json`, which it polls instead when the two disagree.

## Review

### Assumptions

- A1 [high]: the extension's uuid is `principia-deck@neuton8.github.io` (name@domain, from the GitHub owner), because GNOME requires a uuid and this one follows its convention. Tasks: T7, T13, T15, T16. Instead: `principia-deck@principia`.
- A2: `install.sh` refuses to run from a path containing `/plugins/cache/` and names the marketplace path instead, because that copy is replaced on each principia update and the link would break. Tasks: T7, T13. Instead: link the cache copy and re-run after each update.
- A3: `install.sh` also removes the uuid from `disabled-extensions` and warns when `disable-user-extensions` is true, because either would keep the deck off after the logout. Tasks: T13. Instead: touch only `enabled-extensions`.
- A4: the logic tests are plain `gjs -m` scripts with a 30-line helper `tests/deck/assert.js`, because the repo adds no dependencies. Tasks: T1 to T6. Instead: jasmine-gjs.
- A5: clicking a notification whose session has no matching window opens the deck menu, as agreed for systems where raising fails. Tasks: T15. Instead: do nothing.
- A6: the icon is the theme's `utilities-terminal-symbolic`; a row shows `title · state · age` on line 1 and `folder · preview · note` on line 2; an empty deck shows "No Claude Code sessions". Tasks: T15. Instead: another icon or layout.
- A7: `claude` is found with `GLib.find_program_in_path`, else `~/.local/bin/claude`. Tasks: T14. Instead: PATH only.
- A8: session-file events are debounced 200 ms; a transcript is re-read only when its size or the session's status changed. Tasks: T14, T15. Instead: re-read on every event.
- A9: `metadata.json` declares `"shell-version": ["49"]`, so GNOME 50 needs a one-line bump. Tasks: T15. Instead: also list 50, untested.
- A10: version 0.22.0 → 0.23.0 in plugin.json and marketplace.json; the plugin.json description gains "a GNOME session deck" and the keyword `gnome-extension`. Tasks: T16. Instead: no bump.
- A11: README gets a "Session deck (GNOME)" section and the gjs test loop under Development; troubleshooting gets 4 rows. Tasks: T16. Instead: README only.
- A12: Final verification runs the extension once in a throwaway headless GNOME Shell (in-memory settings, a temp data dir) to catch load errors before the manual check. Tasks: none. Instead: manual check only.

### Files touched

- `deck/extension/`: metadata.json, extension.js, source.js, stylesheet.css, lib/sessions.js, lib/transcript.js, lib/rules.js, lib/rows.js, lib/timers.js, lib/windows.js. The extension (A1, A5 to A9).
- `deck/`: install.sh. Install and remove (A2, A3).
- `tests/deck/`: assert.js, sessions.test.js, transcript.test.js, rules.test.js, rows.test.js, timers.test.js, windows.test.js. Logic tests (A4).
- `tests/`: deck-install.test.sh. Install test.
- `README.md`, `docs/wiki/troubleshooting.md`: how to install and fix it (A11).
- `.claude-plugin/`: plugin.json, marketplace.json. Version (A10).
- `docs/BACKLOG.md`, `docs/changes/session-deck/`: the card and this change.

### Risks

- Claude Code changes its session files or `claude agents --json` (agent view is a research preview): both parsers skip what they do not recognise, and the 60 s check switches to the other source. Mitigation: S4's tests; the manual check after each Claude Code update shows a blank deck at once.
- Code that runs inside GNOME Shell has no unit test: an exception in `enable()` makes GNOME turn the extension off. Mitigation: all logic lives in the tested `lib/` modules; the headless smoke check (A12) and the manual checklist cover the glue.
- Riskiest task: T15 extension.js, because it is the only code against GNOME Shell 49's St, Clutter, Meta and MessageTray APIs, and a mistake shows only at login.

## User stories

Terms used below. **Session**: one running Claude Code process, as listed by `~/.claude/sessions/<pid>.json` or `claude agents --json`. **State**: `busy`, `waiting` (with `waitingFor`) or `idle`, and the time it changed (`statusUpdatedAt`). **Title**: the session's last `custom-title` record in its transcript, else its last `ai-title` record. **Seen**: the session's window had keyboard focus at some moment after its last state change. **Needs you**: state `waiting` or `idle`, and not seen.

### S1: The top bar counts the sessions that need you

Given several running sessions, when their states or the focused window change, then the top-bar icon shows the number of sessions that need you, and shows the icon alone when that number is 0.

Validation: automated unit test of the count function (gjs), plus the manual check in S9.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S1.1 | A waiting (not seen), B idle (not seen), C busy | 2 | user | exact |
| S1.2 | Case 1, then A's window gets focus | 1 | user | exact |
| S1.3 | No sessions | icon alone, no number | user | exact |
| S1.4 | B idle and seen, then B goes busy, then idle again, not seen since | B counts again: 1 for B | user | exact |
| S1.5 | A waiting, its window already focused when it changed to waiting | A does not count | user | exact |

### S2: The deck lists every session in a fixed order

Given running sessions, when the user opens the popup, then each session has one row with its title, the last part of its folder, its state (for `waiting`, the `waitingFor` reason), the time in that state and the preview of S7, ordered `waiting` first, then `idle`, then `busy`, each group oldest change first.

Validation: automated unit test of the row builder with a fixed `now` (gjs).

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S2.1 | busy X changed at t-5 min; idle Y at t-2 min; waiting Z at t-1 min; idle W at t-30 min | order Z, W, Y, X | user | exact |
| S2.2 | time in state 45 s | `45s` | user | exact |
| S2.3 | time in state 12 min 30 s | `12m` | user | exact |
| S2.4 | time in state 2 h 5 min | `2h05m` | user | exact |
| S2.5 | cwd `/home/u/code/principia` | folder `principia` | user | exact |
| S2.6 | waiting, `waitingFor` = `permission prompt` | state text `waiting: permission prompt` | reference: Claude Code 2.1.335 `waitingFor` values | exact |

### S3: Dead sessions never show

Given a session file, when the deck reads it, then the session is listed only if `/proc/<pid>/stat` exists and its field 22 equals the file's `procStart`.

Validation: automated unit test with fixture files and an injected `/proc` reader (gjs).

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S3.1 | pid alive, field 22 = `procStart` | listed | reference: Claude Code 2.1.335 (`procStart` = /proc stat field 22, checked on pid 153428) | exact |
| S3.2 | no `/proc/<pid>` | not listed | property: a dead process has no /proc entry | exact |
| S3.3 | pid alive, field 22 differs (pid reused) | not listed | property: start time identifies the process | exact |

### S4: The deck falls back to `claude agents --json` when the files stop agreeing

Given the deck watches `~/.claude/sessions/`, when the once-a-minute check finds that the live session ids from the files differ from those of `claude agents --json`, or a file lacks `sessionId` or `status`, then the deck takes its sessions from `claude agents --json` polled every 5 s, and returns to the files at the first later check where both agree.

Validation: automated unit test of the source selector with injected file and command outputs (gjs).

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S4.1 | files {a,b}, command {a,b} | files mode | user | exact |
| S4.2 | files {a}, command {a,b} | poll mode, rows from command | user | exact |
| S4.3 | a file without `status` | poll mode | user | exact |
| S4.4 | poll mode, next check files {a,b} = command {a,b} | files mode | user | exact |
| S4.5 | `claude` not on PATH or exits non-zero | files mode kept, no crash | user | exact |

### S5: Notifications follow the 10 s / 60 s rule

Given a session changes state at t = 0, when time passes, then one notification is raised when it is still `waiting` at t = 10 s or still `idle` at t = 60 s, unless its window has focus at that moment; at most one per state change; and the notification is withdrawn when the session goes `busy` or ends. Title: the session title. Body: `Needs you: <waitingFor>` or `Finished its turn`.

Validation: automated unit test of the rule with an injected clock and focus check (gjs).

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S5.1 | waiting at 0, still waiting at 10 s, not focused | 1 notification at 10 s | user | exact |
| S5.2 | waiting at 0, busy at 8 s | none | user | exact |
| S5.3 | idle at 0, still idle at 60 s, not focused | 1 notification at 60 s | user | exact |
| S5.4 | idle at 0, observed at 59 s | none yet | user | exact |
| S5.5 | waiting at 0, its window focused at 10 s | none | user | exact |
| S5.6 | case 1, still waiting at 600 s | still 1 in total | user | exact |
| S5.7 | case 1, then busy at 30 s | notification withdrawn | user | exact |
| S5.8 | case 7, then waiting again at 40 s, not focused at 50 s | a second notification at 50 s | user | exact |
| S5.9 | case 1, session ends at 20 s | notification withdrawn | user | exact |

### S6: A click raises the session's window

Given a session with title T, when the user clicks its row or its notification, then the window whose title, with its leading run of non-letter, non-digit characters and spaces removed, equals T is activated (raised, workspace switched); with no match nothing is raised and the row reads `window not found`; with several matches the first is raised and the row reads `N windows share this title`.

Validation: automated unit test of the title normaliser and matcher (gjs), plus the manual check in S9.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S6.1 | T = `Principia grill I-03`, window `◐ Principia grill I-03` | match | reference: Claude Code 2.1.335 window titles in Terminator 2.1.4 | exact |
| S6.2 | T = `01dec_notes`, window `✳ 01dec_notes` | match (leading digits kept) | reference: same | exact |
| S6.3 | custom-title `alfarag-login` after ai-title `Login flow` | T = `alfarag-login` | reference: Claude Code transcript records | exact |
| S6.4 | no window with T | nothing raised, `window not found` | user | exact |
| S6.5 | two windows `✳ Claude Code`, T = `Claude Code` | first raised, `2 windows share this title` | user | exact |

### S7: Each row previews what the session last said or asks

Given the session's transcript, when the deck builds its row, then the preview is: for `waiting` with a pending `AskUserQuestion`, its first question's text; for `waiting` with another pending tool, `<tool name>: <first line of input.command, else input.file_path, else input.description>`; otherwise the first line of the last assistant text block. Cut to 80 characters with `…`. Only the last 256 KB of the transcript are read.

Validation: automated unit test with fixture JSONL lines (gjs).

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S7.1 | last assistant record has text `Settled: B+A.\nMore` | `Settled: B+A.` | reference: Claude Code 2.1.335 transcript format | exact |
| S7.2 | waiting, last tool_use `AskUserQuestion` with question `Which lane fits?` | `Which lane fits?` | reference: same | exact |
| S7.3 | waiting, last tool_use `Bash` with command `npm test\nls` | `Bash: npm test` | reference: same | exact |
| S7.4 | text of 120 characters | first 79 characters + `…` | user | exact |
| S7.5 | no assistant record in the tail | empty preview | user | exact |

### S8: One script installs and removes the extension

Given principia's marketplace folder, when the user runs `bash <principia>/deck/install.sh`, then `~/.local/share/gnome-shell/extensions/<uuid>` is a symlink to `<marketplace>/deck/extension`, `<uuid>` is in `org.gnome.shell enabled-extensions`, and the script prints that a logout loads the deck; a second run changes nothing; `install.sh --remove` removes the link and the uuid.

Validation: automated `tests/deck-install.test.sh` with `HOME` in a temp dir and a stub `gsettings` on `PATH`.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S8.1 | fresh HOME | link created, uuid enabled, exit 0 | user | exact |
| S8.2 | run twice | same link, uuid once, exit 0 | property: idempotent | exact |
| S8.3 | `--remove` after install | no link, uuid gone, exit 0 | user | exact |
| S8.4 | a real directory already at the link path | exit 1, nothing changed, message names the path | user | exact |

### S9: End to end on GNOME

Given the extension installed and the user logged back in, with two Claude Code sessions in two terminal windows, when one stops on a permission prompt while the user works in the other window, then within about 10 s a notification appears and the top bar shows 1; clicking the notification raises that window and the number drops to 0; the popup lists both sessions in the S2 order.

Validation: manual: the user runs the scenario after `bash deck/install.sh` and a logout, and checks each outcome.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S9.1 | permission prompt in session A, user in window B | notification after 10 s, top bar `1` | user | ±3 s |
| S9.2 | click the notification | window A in front, top bar without number | user | exact |
| S9.3 | open the popup | A then B rows, titles as in the dock | user | exact |

### S10: The deck is idle when nothing changes

Given files mode and the popup closed, when no session file changes, then the deck runs no periodic work more often than once per 60 s; the popup's times refresh once per second only while it is open.

Validation: automated unit test of the scheduler's timer table (gjs), plus manual: `top` shows no gnome-shell CPU rise with the deck on.

| Case | Input | Expected | Origin | Tolerance |
| --- | --- | --- | --- | --- |
| S10.1 | files mode, popup closed | periodic timers: the 60 s check only | property: event-driven design | exact |
| S10.2 | popup open | adds a 1 s refresh, removed on close | user | exact |
| S10.3 | poll mode | 5 s poll plus the 60 s check | user | exact |

## Decisions

| # | Decision | Choice | Why | Ref |
| --- | --- | --- | --- | --- |
| 1 | Use Claude Code's agent view (`claude agents`) as the deck? | No: keep the Terminator windows and build a deck over them | Agent view hides interactive sessions until each is backgrounded, and its alerts do not reach Terminator | |
| 2 | What the deck does | List with state and time, raise the window, notify, plus a preview | New sessions, closing, arranging and replying each need their own per-system code or put work at risk | |
| 3 | When to notify | Still waiting at 10 s, still idle at 60 s, one per change, skipped for the focused window, withdrawn on busy or end | Delays avoid noise for a session the user is watching; Claude Code's own alerts use 6 s and 60 s | |
| 4 | Platforms | GNOME on Linux only | The user always uses Linux; only a Shell extension can raise any window on Wayland | |
| 5 | Inside Claude Code or a separate app | A separate app (a GNOME Shell extension), nothing inside the Claude Code screen | A pane or band would crowd the screen | |
| 6 | Start | At login, an icon with a count in the top bar | Notifications must not depend on remembering to open the deck | |
| 7 | Distribution | Local install from principia, not extensions.gnome.org | Private, no review wait, updates with principia, still managed in Extension Manager | |
| 8 | Data source and serving | B+A: watch `~/.claude/sessions/`, cross-check and fall back to `claude agents --json` | Reacts at once, near zero CPU, true time in state, and the documented command as safety net | `tree.md` |
| 9 | What the number counts | Waiting or idle sessions whose window was not focused since the change | Like unread messages: finished sessions left alone do not keep the number up | |
| 10 | How to install | `bash <principia>/deck/install.sh` plus a README section | No code in Claude Code sessions, no context cost | |

## Out of scope

- macOS, Windows and non-GNOME desktops, because the user uses only GNOME on Linux.
- Publishing on extensions.gnome.org, because it makes the code public and adds a review per version.
- Replying to a session from the deck, because it would need a terminal inside the deck.
- Starting, stopping or closing sessions, because the user opens sessions from the folder and closing risks the turn in progress.
- Arranging or tiling windows, because it needs window-manager code with little gain.
- Attaching background sessions, because they have no window; their rows say `window not found`.
- A preferences screen, because every value was fixed in the interview.
- Anything inside the Claude Code screen (pane, band, status row), because it would crowd the screen.
- Changes to principia's hooks, because Claude Code already records the session state.
- Windows whose title a multiplexer (tmux) overrides, and sessions in VS Code or the Desktop app, because their titles do not match; their rows say `window not found`.

## Tolerances

None: no test asserts a computed floating-point number; every expected value is exact.

## Conventions

- Root: the repository root (written `<R>` below only in prose; every path in a task is relative to it).
- JavaScript is GJS ESM for GNOME Shell 49 and gjs 1.86: 2-space indent, single quotes, semicolons, `const`/`let`, JSDoc on every export. Never use `Lang`, `Mainloop` or `ByteArray`.
- The modules in `deck/extension/lib/` are pure: they import nothing (no `gi://`, no `resource://`, no `system`) and use only standard JavaScript, so `gjs -m` can test them outside the shell. A stub body is `throw new Error('not implemented');`.
- gjs tests live in `tests/deck/*.test.js`, import `{test, eq, done}` from `./assert.js` and the module under test by relative path (`../../deck/extension/lib/<name>.js`), call `done()` last, and run with `gjs -m <file>` from the root. They print `ok <case>` or `FAIL <case>: <why>`, then `<n> pass, <m> fail`, and exit 1 on any fail. Case names are the story case IDs (`S5.3`); extra cases use `X<n>`.
- Shell scripts: bash, `#!/usr/bin/env bash`, `set -u`. Shell tests print the same lines and exit 1 on any fail, like `tests/hook-guard.test.sh`.
- No new dependency: no npm, jq, python, node, jasmine or any library.
- Commands, from the root: `for t in tests/deck/*.test.js; do gjs -m "$t" || exit 1; done`, `bash tests/deck-install.test.sh`, `claude plugin validate .`, `claude plugin test . && for t in tests/*.test.sh; do bash "$t" || exit 1; done`.
- Markdown docs: English, short sentences, no em dashes.
- Executors never commit.
- Before each wave, read the `#plan/` of every other card in docs/BACKLOG.md carrying `#executing/` and add the create/modify paths of its tasks to every executor's Don't list.
- A failing build or test in a file outside this plan's Files is not fixed: run `bash skills/ideas/backlog.sh -b docs/BACKLOG.md ready`, name the executing plan that owns the file, wait and re-run. When an executor edited a file outside its Files that another open plan lists, run `bash skills/ideas/backlog.sh -b docs/BACKLOG.md link I-17 touches <other> <file>`.

### Contracts (every task relies on them)

**Session object**, the one shape every module passes around (key order as written):

```js
{ id: 'a219b772-…', pid: 103134, cwd: '/home/u/proj', kind: 'interactive', name: 'proj-6e',
  status: 'busy' | 'waiting' | 'idle', waitingFor: 'permission prompt' | null,
  changedAt: 1796267985861 | null, procStart: '1836698' | null }
```

**Session file**, `~/.claude/sessions/<pid>.json`, written by Claude Code (real example; other keys are ignored):

```json
{"pid":153428,"sessionId":"6a2f2580-9179-4fed-90c6-1a1e72929502","cwd":"/home/u/code/principia","startedAt":1796261010108,"procStart":"1836698","kind":"interactive","name":"principia-63","status":"busy","updatedAt":1796267827859,"statusUpdatedAt":1796267827859}
```

`waitingFor` (a string) is present only while `status` is `waiting`. `procStart` equals field 22 (start time) of `/proc/<pid>/stat`. The folder also holds `<pid>.<hash>.key` files, which are ignored.

**`claude agents --json`** prints a JSON array; an entry with a live process has `pid` and `status` (`busy` | `waiting` | `idle`), plus `sessionId`, `name`, `cwd`, `kind` and, while waiting, `waitingFor` (`permission prompt`, `input needed`, `sandbox request`, `worker request`, `dialog open`). It has no `statusUpdatedAt`.

**Transcript**, `~/.claude/projects/<any folder>/<sessionId>.jsonl`, one JSON record per line. The records used:

```json
{"type":"ai-title","aiTitle":"Principia multi-session agent desk","sessionId":"…"}
{"type":"custom-title","customTitle":"alfarag-login","sessionId":"…"}
{"type":"assistant","message":{"role":"assistant","content":[{"type":"text","text":"Settled: B+A.\nMore"},{"type":"tool_use","name":"AskUserQuestion","input":{"questions":[{"question":"Which lane fits?"}]}}]}}
```

A Bash tool_use has `"input":{"command":"npm test"}`. Claude Code rewrites the title record every few turns, so the last 256 KB of a transcript always hold one.

**Tracker actions**: `{type: 'notify', id, body}` and `{type: 'withdraw', id}`, keys in that order.

**Constants**: waiting delay 10000 ms, idle delay 60000 ms, check 60000 ms, poll 5000 ms, menu refresh 1000 ms, tail 262144 bytes, preview 80 characters, uuid `principia-deck@neuton8.github.io`.

## Tasks

### T1: Add the gjs test helper

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `tests/deck/assert.js` (create)
- **Instructions**:
  1. Create the file with exactly this content:
     ```js
     // Minimal test helper for gjs -m tests: ok/FAIL lines, a summary, exit 1 on failure.
     import System from 'system';

     let pass = 0;
     let fail = 0;

     /**
      * Run one named case; a thrown error fails it.
      * @param {string} name
      * @param {() => void} fn
      */
     export function test(name, fn) {
       try {
         fn();
         print(`ok ${name}`);
         pass += 1;
       } catch (e) {
         print(`FAIL ${name}: ${e.message}`);
         fail += 1;
       }
     }

     /**
      * Throw unless JSON.stringify(got) === JSON.stringify(want).
      * @param {*} got
      * @param {*} want
      * @param {string} [label]
      */
     export function eq(got, want, label = '') {
       const g = JSON.stringify(got);
       const w = JSON.stringify(want);
       if (g !== w)
         throw new Error(`${label ? `${label}: ` : ''}got ${g}, want ${w}`);
     }

     /** Print the summary; exit 1 when any case failed. Call once, last. */
     export function done() {
       print(`${pass} pass, ${fail} fail`);
       if (fail > 0)
         System.exit(1);
     }
     ```
- **Acceptance criteria**:
  - [ ] The file exists with the content above.
  - [ ] A passing case prints `ok <name>`, a failing one `FAIL <name>: got …, want …`, and `done()` exits 1 when any failed.
- **Verify**: `printf "import {test, eq, done} from 'file://tests/deck/assert.js';\ntest('one', () => eq([1], [1]));\ntest('two', () => eq(1, 2));\ndone();\n" > /tmp/deck-assert-check.js && gjs -m /tmp/deck-assert-check.js; echo "exit $?"` → `ok one`, `FAIL two: got 1, want 2`, `1 pass, 1 fail`, `exit 1`.
- **Don't**:
  - Edit files not listed under Files.
  - Add a test framework or any dependency.

### T2: Write the session-source tests (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1
- **Files**:
  - `tests/deck/sessions.test.js` (create)
  - `deck/extension/lib/sessions.js` (create, stub)
- **Instructions**:
  1. Create the stub `sessions.js` (pure module, no imports) exporting these, each with its JSDoc and the body `throw new Error('not implemented');` (`STATUSES` is a real constant):
     - `export const STATUSES = ['busy', 'waiting', 'idle'];`
     - `parseSessionFile(text)` → Session or `null`. Doc: parses one `~/.claude/sessions/<pid>.json` text; `null` when it is not JSON or lacks a numeric `pid`, a string `sessionId`, a `status` in STATUSES or a string `procStart`.
     - `statStartTime(statText)` → string or `null`. Doc: field 22 of a `/proc/<pid>/stat` text, counted after the last `)`.
     - `isAlive(session, statText)` → boolean. Doc: `statText` is the stat text or `null` when the file does not exist; true when `statStartTime(statText) === session.procStart`.
     - `parseAgentsJson(text)` → Session[] or `null`. Doc: parses `claude agents --json` output; `null` when not a JSON array.
     - `nextMode(check)` → `'files'` or `'poll'`. Doc: `check = {fileShapeOk: boolean, filePids: number[], commandPids: number[] | null}`; `commandPids` is `null` when the command is missing or failed.
     The Session shape is the one in Conventions › Contracts.
  2. Create `sessions.test.js` importing `{test, eq, done}` from `./assert.js` and every export above from `../../deck/extension/lib/sessions.js`. Shared fixtures in the file:
     ```js
     const FILE = '{"pid":153428,"sessionId":"s1","cwd":"/home/u/p","kind":"interactive","name":"p-1","status":"waiting","waitingFor":"permission prompt","procStart":"1836698","statusUpdatedAt":1000}';
     // comm with a space and a ')' inside, fields 4..21 as numbers, field 22 = start time
     const stat = start => '153428 (claude) code) S ' + Array.from({length: 18}, (_, i) => String(i + 4)).join(' ') + ` ${start} 0 0`;
     const AGENTS = '[{"pid":1,"sessionId":"a","cwd":"/x","kind":"interactive","status":"idle"},{"pid":2,"sessionId":"b","cwd":"/y","kind":"interactive","status":"waiting","waitingFor":"permission prompt"},{"cwd":"/z","kind":"background","state":"done"}]';
     ```
  3. Cases (case name first):
     - `X1`: `parseSessionFile(FILE)` equals `{id: 's1', pid: 153428, cwd: '/home/u/p', kind: 'interactive', name: 'p-1', status: 'waiting', waitingFor: 'permission prompt', changedAt: 1000, procStart: '1836698'}`.
     - `S3.1`: `isAlive(parseSessionFile(FILE), stat('1836698'))` is `true`; also `statStartTime(stat('1836698'))` is `'1836698'`.
     - `S3.2`: `isAlive(parseSessionFile(FILE), null)` is `false`.
     - `S3.3`: `isAlive(parseSessionFile(FILE), stat('999'))` is `false`.
     - `S4.1`: `nextMode({fileShapeOk: true, filePids: [1, 2], commandPids: [2, 1]})` is `'files'`.
     - `S4.2`: `nextMode({fileShapeOk: true, filePids: [1], commandPids: [1, 2]})` is `'poll'`; and `parseAgentsJson(AGENTS).map(s => [s.id, s.pid, s.status, s.waitingFor, s.changedAt])` equals `[['a', 1, 'idle', null, null], ['b', 2, 'waiting', 'permission prompt', null]]` (the entry without `pid` is skipped).
     - `S4.3`: `parseSessionFile('{"pid":1,"sessionId":"a","procStart":"5"}')` is `null`; and `nextMode({fileShapeOk: false, filePids: [1], commandPids: [1]})` is `'poll'`.
     - `S4.4`: `nextMode({fileShapeOk: true, filePids: [1, 2], commandPids: [1, 2]})` is `'files'`.
     - `S4.5`: `nextMode({fileShapeOk: true, filePids: [1], commandPids: null})` is `'files'`; and `parseAgentsJson('not json')` is `null`.
     Wrap each in `test('<name>', () => { … })` with `eq`; end with `done();`.
- **Acceptance criteria**:
  - [ ] `sessions.test.js` has the 9 cases X1, S3.1 to S3.3, S4.1 to S4.5 with the inputs and expected values above, verbatim.
  - [ ] Every case fails with `not implemented`; no SyntaxError or import error.
- **Verify**: `gjs -m tests/deck/sessions.test.js; echo "exit $?"` → 9 lines `FAIL <case>: not implemented`, then `0 pass, 9 fail`, `exit 1`.
- **Don't**:
  - Edit files not listed under Files.
  - Implement the functions or run the stub to obtain an expected value.
  - Import `gi://` or `resource://` modules in `sessions.js`.

### T3: Write the transcript tests (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1
- **Files**:
  - `tests/deck/transcript.test.js` (create)
  - `deck/extension/lib/transcript.js` (create, stub)
- **Instructions**:
  1. Create the stub `transcript.js` (pure, no imports) exporting, with JSDoc and stub bodies (constants are real):
     - `export const TAIL_BYTES = 262144;` and `export const PREVIEW_MAX = 80;`
     - `parseTail(text, cut)` → object[]. Doc: splits a transcript tail on `\n`; when `cut` is true the read started past byte 0, so the first line is partial and dropped; lines that are not JSON objects are skipped; records in file order.
     - `titleOf(records)` → string. Doc: `customTitle` of the last `custom-title` record, else `aiTitle` of the last `ai-title` record, else `''`.
     - `previewOf(records, status)` → string. Doc: for `status === 'waiting'` and a `tool_use` in the last assistant record: an `AskUserQuestion`'s first question, else `<tool name>: <first line of input.command, else input.file_path, else input.description>`; otherwise the first line of the last assistant text item; cut to 80 characters as the first 79 plus `…`; `''` when there is no assistant record.
  2. Create `transcript.test.js` importing `{test, eq, done}` and the exports. Helpers in the file:
     ```js
     const rec = o => JSON.stringify(o);
     const say = text => rec({type: 'assistant', message: {role: 'assistant', content: [{type: 'text', text}]}});
     const tool = (name, input) => rec({type: 'assistant', message: {role: 'assistant', content: [{type: 'tool_use', name, input}]}});
     const parse = lines => parseTail(lines.join('\n'), false);
     ```
  3. Cases:
     - `S6.3`: `titleOf(parse([rec({type: 'ai-title', aiTitle: 'Login flow'}), rec({type: 'custom-title', customTitle: 'alfarag-login'})]))` is `'alfarag-login'`.
     - `S7.1`: `previewOf(parse([say('Settled: B+A.\nMore')]), 'idle')` is `'Settled: B+A.'`.
     - `S7.2`: `previewOf(parse([say('Before'), tool('AskUserQuestion', {questions: [{question: 'Which lane fits?'}]})]), 'waiting')` is `'Which lane fits?'`.
     - `S7.3`: `previewOf(parse([tool('Bash', {command: 'npm test\nls'})]), 'waiting')` is `'Bash: npm test'`.
     - `S7.4`: `previewOf(parse([say('a'.repeat(120))]), 'idle')` is `'a'.repeat(79) + '…'`.
     - `S7.5`: `previewOf(parse([rec({type: 'user', message: {role: 'user', content: 'hi'}})]), 'idle')` is `''`.
     - `X1`: `parseTail('artial line"}\n' + rec({type: 'ai-title', aiTitle: 'T'}) + '\nnot json\n', true)` has length 1 and `titleOf` of it is `'T'`.
     - `X2`: `titleOf(parse([rec({type: 'custom-title', customTitle: 'mine'}), rec({type: 'ai-title', aiTitle: 'later'})]))` is `'mine'` (a custom title wins wherever it is).
  4. End with `done();`.
- **Acceptance criteria**:
  - [ ] The 8 cases above are in the file with their inputs and expected values verbatim.
  - [ ] Every case fails with `not implemented`; no SyntaxError or import error.
- **Verify**: `gjs -m tests/deck/transcript.test.js; echo "exit $?"` → 8 lines `FAIL <case>: not implemented`, `0 pass, 8 fail`, `exit 1`.
- **Don't**:
  - Edit files not listed under Files.
  - Implement the functions or run the stub to obtain an expected value.

### T4: Write the count and notification-rule tests (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1
- **Files**:
  - `tests/deck/rules.test.js` (create)
  - `deck/extension/lib/rules.js` (create, stub)
- **Instructions**:
  1. Create the stub `rules.js` (pure, no imports): `export const WAITING_DELAY_MS = 10000;`, `export const IDLE_DELAY_MS = 60000;` and `export class Tracker` whose `constructor()` does nothing and whose methods throw `new Error('not implemented')`, with this JSDoc:
     - `update(sessions, now, focusedIds)`: feeds the current Session list (shape in Conventions › Contracts), the time in ms and a `Set` of session ids whose window has focus; returns the actions `{type: 'notify', id, body}` / `{type: 'withdraw', id}`.
     - `changedAt(id)`: ms when the session's current state began, or `null`.
     - `needsYouCount()`: the number of sessions waiting or idle and not seen since their change.
     - `nextDeadline()`: the earliest ms at which a pending notification falls due, or `null`.
  2. Create `rules.test.js` importing `{test, eq, done}` and `{Tracker}`. Helpers:
     ```js
     const S = (id, status, changedAt, waitingFor = null) => ({id, pid: 1, cwd: '/p', kind: 'interactive', name: id, status, waitingFor, changedAt, procStart: '1'});
     const NONE = new Set();
     const W = S('A', 'waiting', 0, 'permission prompt');
     ```
  3. Cases, each on a fresh `new Tracker()` (`t`):
     - `S1.1`: `t.update([W, S('B', 'idle', 0), S('C', 'busy', 0)], 0, NONE)`; `t.needsYouCount()` is `2`.
     - `S1.2`: as S1.1, then `t.update([W, S('B', 'idle', 0), S('C', 'busy', 0)], 1000, new Set(['A']))`; count is `1`.
     - `S1.3`: `t.update([], 0, NONE)`; count is `0`.
     - `S1.4`: `t.update([S('B', 'idle', 0)], 0, new Set(['B']))` → count `0`; `t.update([S('B', 'busy', 100)], 100, NONE)`; `t.update([S('B', 'idle', 200)], 200, NONE)` → count `1`.
     - `S1.5`: `t.update([W], 0, new Set(['A']))`; count is `0`.
     - `S5.1`: `t.update([W], 0, NONE)` returns `[]`; `t.update([W], 10000, NONE)` returns `[{type: 'notify', id: 'A', body: 'Needs you: permission prompt'}]`.
     - `S5.2`: `t.update([W], 0, NONE)`; `t.update([S('A', 'busy', 8000)], 8000, NONE)` returns `[]`; `t.update([S('A', 'busy', 8000)], 10000, NONE)` returns `[]`.
     - `S5.3`: `t.update([S('A', 'idle', 0)], 0, NONE)`; `t.update([S('A', 'idle', 0)], 60000, NONE)` returns `[{type: 'notify', id: 'A', body: 'Finished its turn'}]`.
     - `S5.4`: `t.update([S('A', 'idle', 0)], 0, NONE)`; `t.update([S('A', 'idle', 0)], 59000, NONE)` returns `[]`.
     - `S5.5`: `t.update([W], 0, NONE)`; `t.update([W], 10000, new Set(['A']))` returns `[]`.
     - `S5.6`: as S5.1, then `t.update([W], 600000, NONE)` returns `[]`.
     - `S5.7`: as S5.1, then `t.update([S('A', 'busy', 30000)], 30000, NONE)` returns `[{type: 'withdraw', id: 'A'}]`.
     - `S5.8`: as S5.7, then `t.update([S('A', 'waiting', 40000, 'permission prompt')], 40000, NONE)` returns `[]` and `t.update([S('A', 'waiting', 40000, 'permission prompt')], 50000, NONE)` returns `[{type: 'notify', id: 'A', body: 'Needs you: permission prompt'}]`.
     - `S5.9`: as S5.1, then `t.update([], 20000, NONE)` returns `[{type: 'withdraw', id: 'A'}]`.
     - `X1`: `t.update([W], 0, NONE)`; `t.nextDeadline()` is `10000`; after `t.update([W], 10000, NONE)` it is `null`.
     - `X2` (poll mode, no change time): `t.update([S('A', 'idle', null)], 5000, NONE)`; `t.changedAt('A')` is `5000`; `t.update([S('A', 'idle', null)], 64999, NONE)` returns `[]`; `t.update([S('A', 'idle', null)], 65000, NONE)` returns `[{type: 'notify', id: 'A', body: 'Finished its turn'}]`.
  4. End with `done();`.
- **Acceptance criteria**:
  - [ ] The 16 cases above are in the file with their inputs and expected values verbatim.
  - [ ] Every case fails with `not implemented`; no SyntaxError or import error.
- **Verify**: `gjs -m tests/deck/rules.test.js; echo "exit $?"` → 16 lines `FAIL <case>: not implemented`, `0 pass, 16 fail`, `exit 1`.
- **Don't**:
  - Edit files not listed under Files.
  - Implement the class or run the stub to obtain an expected value.

### T5: Write the row and timer tests (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1
- **Files**:
  - `tests/deck/rows.test.js` (create)
  - `tests/deck/timers.test.js` (create)
  - `deck/extension/lib/rows.js` (create, stub)
  - `deck/extension/lib/timers.js` (create, stub)
- **Instructions**:
  1. Stub `rows.js` (pure, no imports), each with JSDoc and a stub body:
     - `formatAge(ms)` → string. Doc: under 60 s `<s>s`, under 60 min `<m>m`, else `<h>h<mm>m` with two-digit minutes; floors; negative counts as 0.
     - `folderOf(cwd)` → string. Doc: the last non-empty path segment, `'/'` when none.
     - `stateText(session)` → string. Doc: `waiting: <waitingFor>` (`waiting` when null), else the status.
     - `sortSessions(sessions)` → Session[]. Doc: a new array: waiting, then idle, then busy; inside a group ascending `changedAt` (null as 0), then ascending id.
  2. Stub `timers.js` (pure): real constants `export const CHECK_MS = 60000;`, `export const POLL_MS = 5000;`, `export const REFRESH_MS = 1000;` and a stub `periodicTimers({mode, popupOpen})` → `Array<{name, ms}>`. Doc: the periodic timers for a mode (`'files'` or `'poll'`) and popup state, in the order poll, check, refresh.
  3. `rows.test.js` (helper `const S = (id, status, changedAt, waitingFor = null) => ({id, pid: 1, cwd: '/p', kind: 'interactive', name: id, status, waitingFor, changedAt, procStart: '1'});` and `const NOW = 10000000;`). Cases:
     - `S2.1`: `sortSessions([S('X', 'busy', NOW - 300000), S('Y', 'idle', NOW - 120000), S('Z', 'waiting', NOW - 60000), S('W', 'idle', NOW - 1800000)]).map(s => s.id)` equals `['Z', 'W', 'Y', 'X']`.
     - `S2.2`: `formatAge(45000)` is `'45s'`.
     - `S2.3`: `formatAge(750000)` is `'12m'`.
     - `S2.4`: `formatAge(7500000)` is `'2h05m'`.
     - `S2.5`: `folderOf('/home/u/code/principia')` is `'principia'`.
     - `S2.6`: `stateText(S('A', 'waiting', 0, 'permission prompt'))` is `'waiting: permission prompt'`.
  4. `timers.test.js` cases:
     - `S10.1`: `periodicTimers({mode: 'files', popupOpen: false})` equals `[{name: 'check', ms: 60000}]`.
     - `S10.2`: `periodicTimers({mode: 'files', popupOpen: true})` equals `[{name: 'check', ms: 60000}, {name: 'refresh', ms: 1000}]`.
     - `S10.3`: `periodicTimers({mode: 'poll', popupOpen: false})` equals `[{name: 'poll', ms: 5000}, {name: 'check', ms: 60000}]`.
  5. Both files import `{test, eq, done}` from `./assert.js` and end with `done();`.
- **Acceptance criteria**:
  - [ ] The 6 row cases and 3 timer cases are in the files with their inputs and expected values verbatim.
  - [ ] Every case fails with `not implemented`; no SyntaxError or import error.
- **Verify**: `gjs -m tests/deck/rows.test.js; echo "exit $?"; gjs -m tests/deck/timers.test.js; echo "exit $?"` → `0 pass, 6 fail`, `exit 1`, then `0 pass, 3 fail`, `exit 1`; every FAIL line says `not implemented`.
- **Don't**:
  - Edit files not listed under Files.
  - Implement the functions or run the stubs to obtain an expected value.

### T6: Write the window-matching tests (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T1
- **Files**:
  - `tests/deck/windows.test.js` (create)
  - `deck/extension/lib/windows.js` (create, stub)
- **Instructions**:
  1. Stub `windows.js` (pure, no imports), with JSDoc and stub bodies:
     - `normalizeTitle(title)` → string. Doc: removes the leading run of characters that are neither Unicode letters nor digits (spaces included), and trailing spaces.
     - `matchWindows(title, windowTitles)` → number[]. Doc: indices of the window titles whose normalised form equals `title.trim()`; an empty title matches nothing.
     - `clickOutcome(matches)` → `{raise: number | null, note: string}`. Doc: none → `{raise: null, note: 'window not found'}`; one → `{raise: i, note: ''}`; n > 1 → `{raise: first, note: '<n> windows share this title'}`.
  2. `windows.test.js` cases:
     - `S6.1`: `matchWindows('Principia grill I-03', ['◐ Principia grill I-03', 'Files'])` equals `[0]`; `normalizeTitle('◐ Principia grill I-03')` is `'Principia grill I-03'`.
     - `S6.2`: `matchWindows('01dec_notes', ['✳ 01dec_notes'])` equals `[0]`.
     - `S6.4`: `matchWindows('Missing', ['✳ A', '◐ B'])` equals `[]`; `clickOutcome([])` equals `{raise: null, note: 'window not found'}`.
     - `S6.5`: `matchWindows('Claude Code', ['✳ Claude Code', '✳ Claude Code'])` equals `[0, 1]`; `clickOutcome([0, 1])` equals `{raise: 0, note: '2 windows share this title'}`.
     - `X1`: `clickOutcome([3])` equals `{raise: 3, note: ''}`; `matchWindows('', ['✳ '])` equals `[]`.
  3. Import `{test, eq, done}` from `./assert.js`; end with `done();`.
- **Acceptance criteria**:
  - [ ] The 5 cases above are in the file with their inputs and expected values verbatim.
  - [ ] Every case fails with `not implemented`; no SyntaxError or import error.
- **Verify**: `gjs -m tests/deck/windows.test.js; echo "exit $?"` → `0 pass, 5 fail`, `exit 1`; every FAIL line says `not implemented`.
- **Don't**:
  - Edit files not listed under Files.
  - Implement the functions or run the stub to obtain an expected value.

### T7: Write the install-script test (red)

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: none
- **Files**:
  - `tests/deck-install.test.sh` (create)
  - `deck/install.sh` (create, stub)
- **Instructions**:
  1. Stub `deck/install.sh`: `#!/usr/bin/env bash`, a comment line `# Install or remove the Principia Deck GNOME Shell extension (stub).`, then `echo "install.sh: not implemented" >&2` and `exit 3`. Make it executable (`chmod +x`).
  2. Write `tests/deck-install.test.sh` in the style of `tests/hook-guard.test.sh` (`set -u`, `ROOT="$(cd "$(dirname "$0")/.." && pwd)"`, `ok`/`bad` helpers, summary `<n> pass, <m> fail`, exit 1 on any fail, a `mktemp -d` dir removed by `trap`).
  3. A stub `gsettings` written by the test into `$tmp/bin/gsettings` (executable), keeping each key in `$tmp/gs/<key>`:
     ```bash
     #!/usr/bin/env bash
     # fake gsettings: get|set org.gnome.shell <key> [value]
     d="$GS_DIR"; mkdir -p "$d"
     case "$1" in
       get) if [ -f "$d/$3" ]; then cat "$d/$3"; elif [ "$3" = disable-user-extensions ]; then echo false; else echo '@as []'; fi ;;
       set) printf '%s\n' "$4" > "$d/$3" ;;
       *) exit 1 ;;
     esac
     ```
     Every run uses `HOME="$tmp/home" GS_DIR="$tmp/gs" PATH="$tmp/bin:$PATH"`. Let `UUID=principia-deck@neuton8.github.io` and `LINK="$tmp/home/.local/share/gnome-shell/extensions/$UUID"`.
  4. Cases:
     - `S8.1`: run `bash "$ROOT/deck/install.sh"` → exit 0; `readlink "$LINK"` equals `$ROOT/deck/extension`; `$tmp/gs/enabled-extensions` contains `'principia-deck@neuton8.github.io'`; the output contains `Log out`.
     - `S8.2`: run it again → exit 0; the link target is unchanged; `grep -o "'$UUID'" "$tmp/gs/enabled-extensions" | wc -l` is `1`.
     - `S8.3`: run `bash "$ROOT/deck/install.sh" --remove` → exit 0; `[ ! -e "$LINK" ] && [ ! -L "$LINK" ]`; `enabled-extensions` no longer contains `'$UUID'`.
     - `S8.4`: `mkdir -p "$LINK"` (a real folder), run install → exit 1; `[ -d "$LINK" ] && [ ! -L "$LINK" ]`; the output contains `$LINK`. Remove the folder afterwards.
     - `X1` (A2): copy `$ROOT/deck` to `$tmp/home/.claude/plugins/cache/principia/principia/0.23.0/deck`, run that copy's `install.sh` → exit 1; the output contains `plugins/marketplaces/principia`; no link was created.
     - `X2` (A3): start with `$tmp/gs/disabled-extensions` = `['principia-deck@neuton8.github.io']` and `$tmp/gs/enabled-extensions` = `['other@x']`; run install → `enabled-extensions` is `['other@x', 'principia-deck@neuton8.github.io']` and `disabled-extensions` is `@as []`.
     Run the cases in this order: S8.1, S8.2, S8.3, S8.4, X1, X2 (reset `$tmp/gs` and `$tmp/home` before X2).
- **Acceptance criteria**:
  - [ ] The 6 cases above, in that order, with those inputs and expected values.
  - [ ] Against the stub, every case prints `FAIL` (the stub exits 3); the script itself has no syntax error (`bash -n` passes).
- **Verify**: `bash -n tests/deck-install.test.sh && bash tests/deck-install.test.sh; echo "exit $?"` → 6 `FAIL` lines, `0 pass, 6 fail`, `exit 1`.
- **Don't**:
  - Edit files not listed under Files.
  - Call the real `gsettings` or touch the real `$HOME`.
  - Implement the install logic in the stub.

### T8: Implement the session-source logic

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T2
- **Files**:
  - `deck/extension/lib/sessions.js` (modify)
  - `tests/deck/sessions.test.js` (read)
- **Instructions**:
  1. Replace each stub body, keeping the exports, names and JSDoc:
     - `parseSessionFile(text)`: `JSON.parse` in a try (failure → `null`); the value must be a non-null object with `typeof pid === 'number'`, `typeof sessionId === 'string'`, `STATUSES.includes(status)` and `typeof procStart === 'string'`, else `null`. Return, keys in this order: `{id: sessionId, pid, cwd: string or '', kind: string or 'interactive', name: string or '', status, waitingFor: string or null, changedAt: statusUpdatedAt if a number else null, procStart}`.
     - `statStartTime(statText)`: `null` unless a string; `i = statText.lastIndexOf(')')`, `-1` → `null`; `fields = statText.slice(i + 1).trim().split(/\s+/)` (field 3 is index 0); return `fields[19] ?? null`.
     - `isAlive(session, statText)`: `statText !== null && statStartTime(statText) === session.procStart`.
     - `parseAgentsJson(text)`: `JSON.parse` in a try; not an array → `null`. Keep entries that are objects with a numeric `pid` and a status in STATUSES, mapped to `{id: sessionId if a string else String(pid), pid, cwd, kind, name, status, waitingFor, changedAt: null, procStart: null}` with the same defaults as above.
     - `nextMode(check)`: `commandPids === null` → `'files'`; `!fileShapeOk` → `'poll'`; the two pid lists differ as sets (sizes or members) → `'poll'`; else `'files'`.
- **Acceptance criteria**:
  - [ ] All 9 cases of `tests/deck/sessions.test.js` pass.
  - [ ] The module still imports nothing.
- **Verify**: `gjs -m tests/deck/sessions.test.js` → `9 pass, 0 fail`, exit 0.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `tests/deck/sessions.test.js` or `tests/deck/assert.js`, with any tool, Bash included.
  - Import `gi://`, `resource://` or `system`.

### T9: Implement the transcript reader

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T3
- **Files**:
  - `deck/extension/lib/transcript.js` (modify)
  - `tests/deck/transcript.test.js` (read)
- **Instructions**:
  1. `parseTail(text, cut)`: `lines = text.split('\n')`; when `cut`, drop `lines[0]`; for each line with `line.trim() !== ''`, `JSON.parse` in a try and keep it when it is a non-null object; return the list in order.
  2. `titleOf(records)`: walk from the end; the first `custom-title` record with a string `customTitle` wins; if none exists anywhere, the last `ai-title` with a string `aiTitle`; else `''`.
  3. Private helpers: `firstLine(s) = String(s).split('\n')[0].trim()`; `clip(s) = s.length <= PREVIEW_MAX ? s : s.slice(0, PREVIEW_MAX - 1) + '…'`.
  4. `previewOf(records, status)`:
     - `content(r)` is `r.message.content` when `r.type === 'assistant'` and it is a non-empty array, else `null`.
     - `last` = the last record with a `content`; none → `''`.
     - When `status === 'waiting'`: `tool` = the last item of `content(last)` with `type === 'tool_use'`. If `tool.name === 'AskUserQuestion'` and `tool.input?.questions?.[0]?.question` is a string → `clip(firstLine(question))`. Otherwise, for any tool: `arg = tool.input?.command ?? tool.input?.file_path ?? tool.input?.description ?? ''`, `line = firstLine(arg)`, return `clip(line ? `${tool.name}: ${line}` : tool.name)`. No tool → fall through.
     - Text rule: walk records from the end; the first record whose `content` has an item with `type === 'text'` and a non-empty `text` → take the last such item of that record → `clip(firstLine(text))`. None → `''`.
- **Acceptance criteria**:
  - [ ] All 8 cases of `tests/deck/transcript.test.js` pass.
  - [ ] The module still imports nothing.
- **Verify**: `gjs -m tests/deck/transcript.test.js` → `8 pass, 0 fail`, exit 0.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `tests/deck/transcript.test.js` or `tests/deck/assert.js`, with any tool, Bash included.

### T10: Implement the count and notification rule

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T4
- **Files**:
  - `deck/extension/lib/rules.js` (modify)
  - `tests/deck/rules.test.js` (read)
- **Instructions**:
  1. `constructor()`: `this._s = new Map();` (session id → entry `{status, waitingFor, changedAt, seen, notified, active}`).
  2. `update(sessions, now, focusedIds)`, returning `actions` (an array):
     ```js
     const actions = [];
     const present = new Set();
     for (const s of sessions) {
       present.add(s.id);
       let e = this._s.get(s.id);
       const changed = !e || e.status !== s.status ||
         (s.changedAt !== null && s.changedAt !== e.changedAt);
       if (changed) {
         if (e && e.active && s.status === 'busy')
           actions.push({type: 'withdraw', id: s.id});
         const active = Boolean(e && e.active && s.status !== 'busy');
         e = {status: s.status, waitingFor: s.waitingFor, changedAt: s.changedAt ?? now,
           seen: false, notified: false, active};
         this._s.set(s.id, e);
       }
       e.waitingFor = s.waitingFor;
       if (focusedIds.has(s.id))
         e.seen = true;
       const delay = e.status === 'waiting' ? WAITING_DELAY_MS
         : e.status === 'idle' ? IDLE_DELAY_MS : null;
       if (delay !== null && !e.seen && !e.notified && now - e.changedAt >= delay) {
         e.notified = true;
         e.active = true;
         actions.push({type: 'notify', id: s.id, body: e.status === 'waiting'
           ? `Needs you: ${e.waitingFor ?? 'input'}` : 'Finished its turn'});
       }
     }
     for (const [id, e] of this._s) {
       if (present.has(id))
         continue;
       if (e.active)
         actions.push({type: 'withdraw', id});
       this._s.delete(id);
     }
     return actions;
     ```
  3. `changedAt(id)`: `this._s.get(id)?.changedAt ?? null`.
  4. `needsYouCount()`: the number of entries with status `waiting` or `idle` and `!seen`.
  5. `nextDeadline()`: the minimum of `changedAt + delay` over entries with status `waiting` (10000) or `idle` (60000) that are `!seen && !notified`; `null` when there is none.
- **Acceptance criteria**:
  - [ ] All 16 cases of `tests/deck/rules.test.js` pass.
  - [ ] The module still imports nothing.
- **Verify**: `gjs -m tests/deck/rules.test.js` → `16 pass, 0 fail`, exit 0.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `tests/deck/rules.test.js` or `tests/deck/assert.js`, with any tool, Bash included.
  - Change the delays or the notification texts.

### T11: Implement the row and timer helpers

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T5
- **Files**:
  - `deck/extension/lib/rows.js` (modify)
  - `deck/extension/lib/timers.js` (modify)
- **Instructions**:
  1. In `rows.js` replace the stub bodies:
     ```js
     export function formatAge(ms) {
       const s = Math.floor(Math.max(0, ms) / 1000);
       if (s < 60)
         return `${s}s`;
       const m = Math.floor(s / 60);
       if (m < 60)
         return `${m}m`;
       return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}m`;
     }

     export function folderOf(cwd) {
       const parts = String(cwd).split('/').filter(Boolean);
       return parts.length ? parts[parts.length - 1] : '/';
     }

     export function stateText(session) {
       if (session.status === 'waiting')
         return session.waitingFor ? `waiting: ${session.waitingFor}` : 'waiting';
       return session.status;
     }

     const RANK = {waiting: 0, idle: 1, busy: 2};

     export function sortSessions(sessions) {
       return [...sessions].sort((a, b) =>
         (RANK[a.status] ?? 3) - (RANK[b.status] ?? 3) ||
         (a.changedAt ?? 0) - (b.changedAt ?? 0) ||
         (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
     }
     ```
  2. In `timers.js` replace the stub body of `periodicTimers`:
     ```js
     export function periodicTimers({mode, popupOpen}) {
       const out = [];
       if (mode === 'poll')
         out.push({name: 'poll', ms: POLL_MS});
       out.push({name: 'check', ms: CHECK_MS});
       if (popupOpen)
         out.push({name: 'refresh', ms: REFRESH_MS});
       return out;
     }
     ```
  3. Keep every JSDoc comment.
- **Acceptance criteria**:
  - [ ] `tests/deck/rows.test.js`: 6 pass. `tests/deck/timers.test.js`: 3 pass.
- **Verify**: `gjs -m tests/deck/rows.test.js && gjs -m tests/deck/timers.test.js` → `6 pass, 0 fail` then `3 pass, 0 fail`, exit 0.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate any file under `tests/deck/`, with any tool, Bash included.

### T12: Implement the window matcher

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: T6
- **Files**:
  - `deck/extension/lib/windows.js` (modify)
- **Instructions**:
  1. Replace the stub bodies, keeping the JSDoc:
     ```js
     export function normalizeTitle(title) {
       return String(title ?? '').replace(/^[^\p{L}\p{N}]+/u, '').trimEnd();
     }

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

     export function clickOutcome(matches) {
       if (matches.length === 0)
         return {raise: null, note: 'window not found'};
       if (matches.length === 1)
         return {raise: matches[0], note: ''};
       return {raise: matches[0], note: `${matches.length} windows share this title`};
     }
     ```
- **Acceptance criteria**:
  - [ ] `tests/deck/windows.test.js`: 5 pass.
- **Verify**: `gjs -m tests/deck/windows.test.js` → `5 pass, 0 fail`, exit 0.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate any file under `tests/deck/`, with any tool, Bash included.

### T13: Implement the install script

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T7
- **Files**:
  - `deck/install.sh` (modify)
  - `tests/deck-install.test.sh` (read)
- **Instructions**:
  1. Replace the stub with a bash script (`#!/usr/bin/env bash`, `set -u`, keep it executable). Usage: `install.sh` installs, `install.sh --remove` removes; any other argument prints the usage and exits 2.
  2. Variables:
     ```bash
     UUID='principia-deck@neuton8.github.io'
     HERE="$(cd "$(dirname "$(readlink -f "$0")")" && pwd)"
     SRC="$HERE/extension"
     DEST="$HOME/.local/share/gnome-shell/extensions"
     LINK="$DEST/$UUID"
     ```
  3. Before anything else: when `$HERE` matches `*/plugins/cache/*`, print to stderr `install.sh: this copy is replaced on each principia update. Run ~/.claude/plugins/marketplaces/principia/deck/install.sh or the one in your clone.` and exit 1. When `command -v gsettings` fails, print `install.sh: gsettings not found; is this a GNOME desktop?` and exit 1.
  4. List helpers over a gsettings string list (`['a@x', 'b@y']`, or `@as []` when empty), using only bash and sed:
     - `list_has <key> <uuid>`: `gsettings get org.gnome.shell <key>` contains `'<uuid>'`.
     - `list_add <key> <uuid>`: if absent, value `v` without a leading `@as `; `[]` → `['<uuid>']`; else replace the final `]` with `, '<uuid>']`; then `gsettings set org.gnome.shell <key> "<new>"`.
     - `list_remove <key> <uuid>`: if present, delete `'<uuid>'` with its separating `, ` (before or after); a result of `[]` is written as `@as []`.
  5. Install: if `$LINK` exists or is a link and is not a symlink (`[ -e "$LINK" ] && [ ! -L "$LINK" ]`), print `install.sh: <LINK> exists and is not a link; move it away first.` to stderr and exit 1. Otherwise `mkdir -p "$DEST"` and `ln -sfn "$SRC" "$LINK"`. Then `list_add enabled-extensions "$UUID"` and `list_remove disabled-extensions "$UUID"`. If `gsettings get org.gnome.shell disable-user-extensions` prints `true`, print `User extensions are turned off: turn them on in Extension Manager.`. Print `Installed <UUID> -> <SRC>. Log out and back in to load the deck.` Exit 0.
  6. Remove: if `$LINK` is a symlink, `rm "$LINK"`; if it exists and is not a symlink, print `install.sh: <LINK> is not a link; leaving it.` to stderr and exit 1. Then `list_remove enabled-extensions "$UUID"`. Print `Removed <UUID>. Log out and back in to unload it.` Exit 0.
- **Acceptance criteria**:
  - [ ] `bash tests/deck-install.test.sh` prints `6 pass, 0 fail`.
  - [ ] `bash -n deck/install.sh` passes; no `jq`, `python` or `node` in the script.
- **Verify**: `bash -n deck/install.sh && bash tests/deck-install.test.sh` → `6 pass, 0 fail`, exit 0.
- **Don't**:
  - Edit files not listed under Files.
  - Edit, overwrite or regenerate `tests/deck-install.test.sh`, with any tool, Bash included.
  - Run `deck/install.sh` against the real `$HOME` or the real `gsettings`.
  - Call `gnome-extensions enable`: the shell does not know a new extension before the next login.

### T14: Read sessions, the command and transcripts from disk

- **Model**: sonnet
- **Agent**: principia:executor
- **Depends on**: T8, T9
- **Files**:
  - `deck/extension/source.js` (create)
  - `deck/extension/lib/sessions.js` (read)
  - `deck/extension/lib/transcript.js` (read)
- **Instructions**:
  1. Create `source.js`, the only module besides `extension.js` that touches the system. Imports:
     ```js
     import Gio from 'gi://Gio';
     import GLib from 'gi://GLib';
     import {parseSessionFile, isAlive, parseAgentsJson} from './lib/sessions.js';
     import {parseTail, titleOf, previewOf, TAIL_BYTES} from './lib/transcript.js';

     Gio._promisify(Gio.File.prototype, 'load_contents_async');
     Gio._promisify(Gio.File.prototype, 'enumerate_children_async');
     Gio._promisify(Gio.FileEnumerator.prototype, 'next_files_async');
     Gio._promisify(Gio.File.prototype, 'query_info_async');
     Gio._promisify(Gio.File.prototype, 'read_async');
     Gio._promisify(Gio.InputStream.prototype, 'read_bytes_async');
     Gio._promisify(Gio.Subprocess.prototype, 'communicate_utf8_async');
     ```
  2. `export class SessionSource` with `constructor(home)` storing `home`, a `Map` `_paths` (session id → transcript path) and a `Map` `_cache` (session id → `{key, info}`). Methods (all async ones take a `Gio.Cancellable` or `null`):
     - `sessionsDir()` → `home + '/.claude/sessions'`.
     - `async readFiles(cancellable)` → `{sessions, filePids, shapeOk}`. Enumerate `sessionsDir()` (attribute `standard::name`) in batches with `next_files_async(50, …)`. For each name ending in `.json`: load it, decode with `new TextDecoder()`, `parseSessionFile`; `null` sets `shapeOk = false` and skips it. Read `/proc/<pid>/stat` with `load_contents_async` in a try (an error means `null`), and keep the session when `isAlive(session, statText)`. `filePids` are the kept sessions' pids. A missing folder returns `{sessions: [], filePids: [], shapeOk: true}`.
     - `async readCommand(cancellable)` → `{sessions, pids}` or `null`. `path = GLib.find_program_in_path('claude')`, else `home + '/.local/bin/claude'` when `GLib.file_test(p, GLib.FileTest.IS_EXECUTABLE)`, else return `null`. Run `Gio.Subprocess.new([path, 'agents', '--json'], Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_SILENCE)`, `const [stdout] = await proc.communicate_utf8_async(null, cancellable)`; when `!proc.get_successful()` return `null`; `sessions = parseAgentsJson(stdout)`, `null` → `null`; return `{sessions, pids: sessions.map(s => s.pid)}`. Wrap the whole method in a try that returns `null` on any error, except a cancellation, which it rethrows.
     - `async readTranscript(id, status, cancellable)` → `{title, preview}`. Find the path once: for each child folder of `home + '/.claude/projects'`, the first where `<folder>/<id>.jsonl` exists; cache it in `_paths`; not found → `{title: '', preview: ''}` (do not cache the miss). Query `standard::size`; `key = size + ':' + status`; when `_cache.get(id)?.key === key` return the cached info. Otherwise open with `read_async`, `offset = Math.max(0, size - TAIL_BYTES)`, `stream.seek(offset, GLib.SeekType.SET, cancellable)` when `offset > 0`, then call `read_bytes_async` until `size - offset` bytes are read or a read returns 0 bytes, join the chunks into one `Uint8Array`, close the stream, decode with `new TextDecoder('utf-8')` (non-fatal), `records = parseTail(text, offset > 0)`, `info = {title: titleOf(records), preview: previewOf(records, status)}`; store `{key, info}` and return `info`. Any error except a cancellation returns `{title: '', preview: ''}`.
     - `forget(id)`: deletes `id` from `_paths` and `_cache`.
     - `monitor()` → a `Gio.FileMonitor` on `sessionsDir()` (`monitor_directory(Gio.FileMonitorFlags.WATCH_MOVES, null)`), or `null` when the folder does not exist. The caller connects `changed` and calls `cancel()` when done.
  3. A JSDoc comment on the class and every method. No `console.log`.
- **Acceptance criteria**:
  - [ ] `gjs -m deck/extension/source.js` loads with no output and exit 0.
  - [ ] On this machine, with Claude Code sessions running, the check script below prints `files=<n> shapeOk=true command=<n> titles=<t>` with the same `n ≥ 1` twice and `t ≥ 1`.
- **Verify**:
  ```bash
  gjs -m deck/extension/source.js && cat > /tmp/deck-source-check.js <<'EOF'
  import GLib from 'gi://GLib';
  import {SessionSource} from 'file://deck/extension/source.js';
  const loop = new GLib.MainLoop(null, false);
  const src = new SessionSource(GLib.get_home_dir());
  (async () => {
    const f = await src.readFiles(null);
    const c = await src.readCommand(null);
    let titles = 0;
    for (const s of f.sessions)
      if ((await src.readTranscript(s.id, s.status, null)).title) titles += 1;
    print('files=' + f.sessions.length + ' shapeOk=' + f.shapeOk + ' command=' + (c ? c.sessions.length : 'null') + ' titles=' + titles);
  })().catch(e => print('ERROR ' + e.message)).finally(() => loop.quit());
  loop.run();
  EOF
  gjs -m /tmp/deck-source-check.js
  ```
  → one line `files=<n> shapeOk=true command=<n> titles=<t>`, same `n` twice (a session that starts or ends between the two reads can make them differ by one: re-run once), `t ≥ 1`, no `ERROR`.
- **Don't**:
  - Edit files not listed under Files.
  - Edit anything under `deck/extension/lib/` or `tests/`.
  - Write to any file under `~/.claude`.
  - Use synchronous subprocess or file calls (`communicate_utf8`, `load_contents` without `_async`).

### T15: Build the GNOME Shell extension

- **Model**: opus
  Hard because: it is the only code that runs inside GNOME Shell 49, with no unit test; St, Clutter, Meta and MessageTray details must be right the first time, and a mistake shows only at login.
- **Agent**: principia:executor
- **Depends on**: T8, T9, T10, T11, T12
- **Files**:
  - `deck/extension/extension.js` (create)
  - `deck/extension/metadata.json` (create)
  - `deck/extension/stylesheet.css` (create)
  - `deck/extension/lib/` (read: all six modules)
- **Instructions**:
  1. `metadata.json`:
     ```json
     {
       "uuid": "principia-deck@neuton8.github.io",
       "name": "Principia Deck",
       "description": "Every running Claude Code session in one top-bar menu: which ones wait for you, for how long, what they last said, and a click to raise their window. Installed from principia.",
       "shell-version": ["49"],
       "url": "https://github.com/neuton8/principia"
     }
     ```
  2. `stylesheet.css`:
     ```css
     .deck-row-title { font-weight: bold; }
     .deck-row-detail { font-size: 0.9em; color: #9a9a9a; }
     ```
  3. `extension.js` imports `GLib`, `Gio`, `St`, `Clutter`, `Meta` (from `gi://`), `{Extension}` from `resource:///org/gnome/shell/extensions/extension.js`, `* as Main`, `* as PanelMenu`, `* as PopupMenu`, `* as MessageTray` from `resource:///org/gnome/shell/ui/main.js`, `…/panelMenu.js`, `…/popupMenu.js`, `…/messageTray.js`, `{SessionSource}` from `./source.js` (written in parallel by another task with exactly this interface: `new SessionSource(home)`; async `readFiles(c)` → `{sessions, filePids, shapeOk}`; async `readCommand(c)` → `{sessions, pids}` or `null`; async `readTranscript(id, status, c)` → `{title, preview}`; `forget(id)`; `monitor()` → `Gio.FileMonitor` or `null`), and from `./lib/`: `nextMode` (sessions.js), `Tracker` (rules.js), `sortSessions, formatAge, folderOf, stateText` (rows.js), `periodicTimers` (timers.js), `normalizeTitle, matchWindows, clickOutcome` (windows.js). It exports `default class PrincipiaDeck extends Extension` with `enable()` and `disable()` and creates nothing in a constructor.
  4. `enable()` sets, in this order:
     - State: `_source = new SessionSource(GLib.get_home_dir())`, `_tracker = new Tracker()`, `_mode = 'files'`, `_popupOpen = false`, `_sessions = []`, `_info = new Map()` (id → `{title, preview}`), `_rowNotes = new Map()` (id → note), `_notes = new Map()` (id → `MessageTray.Notification`), `_msgSource = null`, `_timers = new Map()` (name → GLib source id), `_debounceId = 0`, `_deadlineId = 0`, `_cancel = new Gio.Cancellable()`, `_refreshing = false`, `_again = false`.
     - Indicator: `_indicator = new PanelMenu.Button(0.0, 'Principia Deck', false)`; a horizontal `St.BoxLayout` holding `new St.Icon({icon_name: 'utilities-terminal-symbolic', style_class: 'system-status-icon'})` and `_label = new St.Label({text: '', y_align: Clutter.ActorAlign.CENTER, visible: false})`; `Main.panel.addToStatusArea(this.uuid, this._indicator)`. Connect `_indicator.menu` `'open-state-changed'` → `(_m, open) => { this._popupOpen = open; if (open) this._renderMenu(); this._applyTimers(); }`.
     - Monitor: `_monitor = this._source.monitor()`; when not null, connect `'changed'` to `_debounce()` (removes a pending `_debounceId`, then a one-shot `GLib.timeout_add(GLib.PRIORITY_DEFAULT, 200, …)` that zeroes `_debounceId`, calls `_refresh()` and returns `GLib.SOURCE_REMOVE`).
     - Focus: `_focusId = global.display.connect('notify::focus-window', () => this._evaluate())`.
     - Then `_applyTimers()` and `_refresh()`.
  5. `_applyTimers()`: `wanted = periodicTimers({mode: this._mode, popupOpen: this._popupOpen})`; remove (`GLib.Source.remove`) every timer whose name is not wanted; add each missing one with `GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => { handler(); return GLib.SOURCE_CONTINUE; })`. Handlers: `poll` → `_refresh()`, `check` → `_check()`, `refresh` → `_renderMenu()`.
  6. `async _refresh()`: return at once when `_cancel` is cancelled. When `_refreshing`, set `_again = true` and return. Otherwise set `_refreshing`; in a try: in files mode `sessions = (await this._source.readFiles(this._cancel)).sessions`; in poll mode `r = await this._source.readCommand(this._cancel)`, and when `r` is `null` set `_mode = 'files'`, call `_applyTimers()` and read the files instead. For each session: `this._info.set(s.id, await this._source.readTranscript(s.id, s.status, this._cancel))`. Forget (`_info.delete`, `_rowNotes.delete`, `_source.forget`) the ids no longer present. `_sessions = sessions`; `_evaluate()`. Catch: ignore a cancellation (`e.matches?.(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED)`); otherwise `console.warn('Principia Deck:', e.message)`. Finally clear `_refreshing` and, when `_again`, clear it and call `_refresh()` again.
  7. `async _check()`: `files = await this._source.readFiles(this._cancel)`, `cmd = await this._source.readCommand(this._cancel)`, `mode = nextMode({fileShapeOk: files.shapeOk, filePids: files.filePids, commandPids: cmd ? cmd.pids : null})`; when it differs from `_mode`, set it, `_applyTimers()` and `_refresh()`. Same error handling as `_refresh`.
  8. `_windows()`: `global.display.list_all_windows().filter(w => w.get_window_type() === Meta.WindowType.NORMAL)`.
  9. `_titleOf(s)`: `this._info.get(s.id)?.title || ''`. `_focusedIds()`: `fw = global.display.focus_window`; none → empty `Set`; `t = normalizeTitle(fw.get_title() ?? '')`; the ids of `_sessions` whose non-empty `_titleOf(s) === t`.
  10. `_evaluate()`: `actions = this._tracker.update(this._sessions, Date.now(), this._focusedIds())`; `notify` → `_notify(a.id, a.body)`; `withdraw` → `_withdraw(a.id)`. Then `n = this._tracker.needsYouCount()`, `_label.text = String(n)`, `_label.visible = n > 0`. Remove a pending `_deadlineId`; when `d = this._tracker.nextDeadline()` is not `null`, set a one-shot `GLib.timeout_add(GLib.PRIORITY_DEFAULT, Math.max(0, d - Date.now()) + 50, …)` that zeroes `_deadlineId`, calls `_evaluate()` and returns `GLib.SOURCE_REMOVE`. When `_popupOpen`, `_renderMenu()`.
  11. `_notify(id, body)`: `s` = the session with that id; `title = this._titleOf(s) || folderOf(s.cwd)`. When `_msgSource` is `null`: `new MessageTray.Source({title: 'Principia Deck', iconName: 'utilities-terminal-symbolic'})`, connect its `'destroy'` to set `_msgSource = null` and clear `_notes`, and `Main.messageTray.add(src)`. When `_notes` has `id`: set its `title` and `body` and `acknowledged = false`. Otherwise `new MessageTray.Notification({source: this._msgSource, title, body})`, connect `'activated'` → `this._raise(id, true)` and `'destroy'` → delete it from `_notes` when it is still the stored one, store it, and `this._msgSource.addNotification(n)`.
  12. `_withdraw(id)`: take it out of `_notes` and `destroy()` it.
  13. `_raise(id, fromNotification)`: `wins = this._windows()`; `out = clickOutcome(matchWindows(this._titleOf({id}), wins.map(w => w.get_title() ?? '')))`; `_rowNotes.set(id, out.note)`; when `out.raise !== null`, `Main.activateWindow(wins[out.raise])`; else, when `fromNotification`, `this._indicator.menu.open()`. Then `_evaluate()`.
  14. `_renderMenu()`: `this._indicator.menu.removeAll()`. No sessions → `new PopupMenu.PopupMenuItem('No Claude Code sessions', {reactive: false})`. Otherwise, with `now = Date.now()`, for `s` of `sortSessions(this._sessions.map(x => ({...x, changedAt: this._tracker.changedAt(x.id) ?? x.changedAt})))`: `item = new PopupMenu.PopupBaseMenuItem({reactive: true, can_focus: true})`; `box = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL, x_expand: true})`; line 1 `new St.Label({text: [this._titleOf(s) || s.name || folderOf(s.cwd), stateText(s), formatAge(now - (s.changedAt ?? now))].join(' · '), style_class: 'deck-row-title'})`; line 2 `new St.Label({text: [folderOf(s.cwd), this._info.get(s.id)?.preview, this._rowNotes.get(s.id)].filter(Boolean).join(' · '), style_class: 'deck-row-detail'})`; `item.add_child(box)`; `item.connect('activate', () => this._raise(s.id, false))`; `this._indicator.menu.addMenuItem(item)`.
  15. `disable()` undoes everything: `_cancel.cancel()`; `GLib.Source.remove` every id in `_timers`, and `_debounceId` and `_deadlineId` when non-zero; `global.display.disconnect(this._focusId)`; `_monitor?.cancel()`; `_msgSource?.destroy()`; `_indicator.destroy()`; then set every field from step 4 to `null` (maps included).
- **Acceptance criteria**:
  - [ ] The three files exist; `metadata.json` is valid JSON with the uuid `principia-deck@neuton8.github.io`.
  - [ ] `extension.js` parses: loading it with `gjs -m` outside the shell fails only on resolving a `resource:///org/gnome/shell` or `gi://` import, never with `SyntaxError`.
  - [ ] Every `timeout_add` has a matching `GLib.Source.remove` path in `disable()`; nothing is created in a constructor; no `Lang`, `Mainloop` or `ByteArray`.
- **Verify**: `gjs -c 'const [ok, b] = imports.gi.GLib.file_get_contents("deck/extension/metadata.json"); print(JSON.parse(new TextDecoder().decode(b)).uuid)' && gjs -m deck/extension/extension.js 2>&1 | grep -c SyntaxError; grep -c 'GLib.Source.remove' deck/extension/extension.js` → `principia-deck@neuton8.github.io`, then `0`, then a count ≥ 1.
- **Don't**:
  - Edit files not listed under Files; edit nothing under `lib/` or `tests/`, and not `source.js` (another task writes it in parallel).
  - Add a preferences screen, a GSettings schema or any dependency.
  - Run `deck/install.sh`, `gnome-extensions` or a nested or headless shell.
  - Use synchronous file or subprocess calls, or `console.log` in normal operation.

### T16: Document the deck and bump the version

- **Model**: haiku
- **Agent**: principia:executor-fast
- **Depends on**: none
- **Files**:
  - `README.md` (modify)
  - `docs/wiki/troubleshooting.md` (modify)
  - `.claude-plugin/plugin.json` (modify)
  - `.claude-plugin/marketplace.json` (modify)
- **Instructions**:
  1. In `README.md`, insert this section right before the line `## Development` (the text between the ````md` fence lines, without the fences):
     ````md
     ## Session deck (GNOME)

     When several Claude Code sessions run at once, the deck shows them all in the GNOME top bar. Its icon counts the sessions that wait for you and that you have not looked at since. Its menu lists every session with its state, how long it has been in it, and what Claude last said or asks; a click raises that session's window. A notification arrives when a session has waited 10 s on a permission prompt or a question, or sat idle 60 s after its turn, unless you are in its window.

     It is a GNOME Shell extension (GNOME 49) that reads the state Claude Code keeps for each session: nothing runs inside the sessions and it costs no tokens. Install it once per PC from principia's marketplace folder, then log out and back in:

     ```sh
     bash ~/.claude/plugins/marketplaces/principia/deck/install.sh   # or <your clone>/deck/install.sh
     ```

     It then shows in Extension Manager's Installed tab, where you can turn it off. A principia update updates it too, after the next logout. To remove it, run the same script with `--remove`.

     ````
  2. In `README.md`'s Development code block, add the line `for t in tests/deck/*.test.js; do gjs -m "$t" || exit 1; done` after the line `claude plugin test . && for t in tests/*.test.sh; do bash "$t" || exit 1; done`, and change the sentence `The second line runs the TypeScript suite and every bash test.` to `The second line runs the TypeScript suite and every bash test; the third runs the deck's logic tests with gjs.`
  3. In `docs/wiki/troubleshooting.md`, append these rows at the end of the table:
     ```md
     | The deck icon does not appear after `install.sh` | On Wayland, GNOME Shell loads a new or updated extension only at login | Log out and back in. Check with `gnome-extensions info principia-deck@neuton8.github.io` (State: ACTIVE). |
     | A deck row says `window not found` | No window carries the session's title: a background session, a VS Code or Desktop session, or a terminal (tmux) that sets its own title | Switch to it by hand; the other rows still work. |
     | A deck row says `2 windows share this title` | Two sessions have the same title, often two new sessions before Claude names them | Rename one with `/rename`; the click then finds the right window. |
     | `install.sh` refuses to run from `.../plugins/cache/...` | That copy is replaced on each principia update, which would break the link | Run `~/.claude/plugins/marketplaces/principia/deck/install.sh` or the one in your clone. |
     ```
  4. In `.claude-plugin/plugin.json`: `"version": "0.22.0"` → `"version": "0.23.0"`; in `description` replace `with a plan band, a status row and a lean memory rule.` by `with a plan band, a status row, a GNOME session deck and a lean memory rule.`; append `"gnome-extension"` to `keywords`.
  5. In `.claude-plugin/marketplace.json`: `"version": "0.22.0"` → `"version": "0.23.0"`.
- **Acceptance criteria**:
  - [ ] README has `## Session deck (GNOME)` once, before `## Development`, and the gjs loop line once.
  - [ ] troubleshooting.md has the 4 new rows.
  - [ ] Both manifests say `0.23.0`; `claude plugin validate .` passes.
- **Verify**: `grep -c '^## Session deck (GNOME)' README.md && grep -c 'gjs -m "$t"' README.md && grep -c 'principia-deck@neuton8.github.io\|window not found\|share this title\|plugins/cache' docs/wiki/troubleshooting.md && grep -c '"version": "0.23.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json && claude plugin validate .` → `1`, `1`, `4`, `plugin.json:1` and `marketplace.json:1`, then validate passes.
- **Don't**:
  - Edit files not listed under Files.
  - Reword other README or wiki text.

## Execution waves

| Wave | Tasks (in parallel) | Gate before the next wave |
| --- | --- | --- |
| 0 | none | `bash skills/ideas/backlog.sh -b docs/BACKLOG.md start I-17` exits 0; on exit 1 print its output, dispatch nothing, and tell the user what the plan waits for. |
| 1 | T1 | T1's Verify prints `ok one`, `FAIL two: got 1, want 2`, `1 pass, 1 fail`, `exit 1`. |
| 2 | T2, T3, T4, T5, T6, T7 | Re-run each Verify: every case FAILs with `not implemented` (gjs) or on its assertion against the stub (shell), no SyntaxError or import error; record each valid red in `docs/changes/session-deck/red.md` with the sha256 of each test file (not the stubs, not `assert.js`). |
| 3 | T8, T9, T10, T11, T12, T13 | Re-run each Verify: all green; `grep '^sha256: ' docs/changes/session-deck/red.md \| sed 's/^sha256: //' \| sha256sum -c --quiet` → no output. |
| 4 | T14, T15, T16 | Re-run each Verify as stated in the task. |

## Final verification

- `for t in tests/deck/*.test.js; do gjs -m "$t" || exit 1; done` → every file ends `<n> pass, 0 fail`, exit 0 (S1, S2, S3, S4, S5, S6, S7, S10).
- `bash tests/deck-install.test.sh` → `6 pass, 0 fail` (S8).
- `claude plugin validate .` → passes; `claude plugin test . && for t in tests/*.test.sh; do bash "$t" || exit 1; done` → passes.
- `gjs -m deck/extension/extension.js 2>&1 | grep -c SyntaxError` → `0`.
- Headless smoke check (A12), run by the orchestrator; it touches neither the real dconf nor the real extensions folder:
  ```bash
  tmp=$(mktemp -d); mkdir -p "$tmp/gnome-shell/extensions"
  ln -s deck/extension "$tmp/gnome-shell/extensions/principia-deck@neuton8.github.io"
  timeout 40 /usr/bin/dbus-run-session -- env XDG_DATA_HOME="$tmp" GSETTINGS_BACKEND=memory bash -c '
    gnome-shell --headless --wayland --no-x11 --virtual-monitor 1280x800 > "$0/shell.log" 2>&1 &
    sleep 12
    gnome-extensions enable principia-deck@neuton8.github.io
    sleep 8
    gnome-extensions info principia-deck@neuton8.github.io > "$0/info.txt" 2>&1
    kill %1' "$tmp"
  grep 'State' "$tmp/info.txt"; grep -c 'JS ERROR' "$tmp/shell.log"
  ```
  → `State: ACTIVE` and `0`. If the headless shell does not start (no `State` line), say so in one line, show the tail of `shell.log`, and rely on the manual checklist. A JS error that names a deck file is a failure: send it back to T15 with the log lines.
- Manual checklist (the orchestrator shows it to the user and waits for "ok" on every line):
  - [ ] Install: run `bash deck/install.sh`, log out and back in; the terminal icon appears in the top bar and the deck shows in Extension Manager's Installed tab (S8).
  - [ ] S9.1: with two Claude Code sessions in two Terminator windows, make one stop on a permission prompt while you work in the other window: a notification appears within about 10 s (±3 s) and the top bar shows `1`.
  - [ ] S9.2: click the notification: that session's window comes to the front and the number disappears.
  - [ ] S9.3: open the deck menu: both sessions are listed, waiting first, with the titles you see in the dock, a state, a time and a preview.
  - [ ] S10: with the menu closed and nothing changing for a minute, `top` shows no CPU rise for gnome-shell.

## Closing

1. Final checks: the commands of `## Final verification` → as stated there.
2. Frozen tests unchanged: `grep '^sha256: ' docs/changes/session-deck/red.md | sed 's/^sha256: //' | sha256sum -c --quiet` → exit 0, no output. Then the manual checklist of `## Final verification`: the user answers ok on every line.
3. Set `status: done` in this file.
4. `bash skills/ideas/backlog.sh -b docs/BACKLOG.md move I-17 done`. Check: `awk '/^## /{c=$0} /\*\*I-17\*\*/{print c}' docs/BACKLOG.md` → `## Done`.
5. Post the block of `## Commit` for the user (executors never commit).

## Commit

```bash
git add deck/ tests/deck/ tests/deck-install.test.sh README.md docs/wiki/troubleshooting.md .claude-plugin/plugin.json .claude-plugin/marketplace.json docs/BACKLOG.md docs/changes/session-deck
git commit -F - <<'EOF'
feat(deck): show every Claude Code session in the GNOME top bar (v0.23.0)

With several Claude Code sessions in several terminal windows, a
session that waits for an answer gets buried and forgotten. The new
GNOME Shell extension in deck/ lists every session in a top-bar menu:
the icon counts the waiting or idle sessions you have not looked at,
each row shows state, time and a preview, a click raises the window,
and a notification fires after 10 s waiting or 60 s idle. It watches
~/.claude/sessions and cross-checks with claude agents --json once a
minute. deck/install.sh links it from principia's marketplace folder.
EOF
```
