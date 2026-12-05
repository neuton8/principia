# Red record: filetree-coexist

## T1: Write the band tests (red)  2026-11-27
$ claude plugin test .
(fail) band model: the header counts the wave, the done and the running tasks [3.13ms]
(fail) band model: a running row is spinner, ID, title, model and time [0.83ms]
(fail) band model: rows follow the task order with done, running and waiting glyphs [0.64ms]
(fail) band model: a failed task ends its row with ✗ FAILED [1.62ms]
(fail) band model: a blocked task ends its row with ⚠ BLOCKED [0.46ms]
(fail) band model: a killed task ends its row with ⊘ killed [0.43ms]
(fail) band model: a task running past slowMs ends its row with ⚠ slow [0.44ms]
(fail) band model: with slowMs null a long run has no marker [0.69ms]
(fail) band model: a task respawned on opus after a sonnet attempt ends its row with ↻ opus [0.50ms]
(fail) band model: bandVisible needs an approved plan and an agent of one of its tasks [0.47ms]
(fail) band model: a plan whose agents all ended keeps the band while approved [0.49ms]
(fail) band model: a done plan passes the band [0.43ms]
(fail) band model: six tasks make seven lines and no fold line [0.48ms]
(fail) band model: twelve tasks fold to alerts, running, waiting, then two fold lines [0.50ms]
(fail) band model: alerts are never folded, even past seven [0.49ms]
(fail) band model: the line count is at most max(8, 1 + alert tasks) [0.53ms]
(fail) band model: a task line presses its card, a fold line presses the pane [3.91ms]
(fail) band model: at 80 columns a slow row carries model and time [0.67ms]
(fail) band model: at 30 columns a failed row cuts the title and drops model and time [0.55ms]
(fail) band model: no line is wider than the band, from 20 columns up [0.57ms]
(fail) band: with no task agent yet the band passes, then shows once one spawns [340.06ms]
(fail) band: a running task agent shows the band with the pane closed or behind a tab [225.10ms]
(fail) band: with no plan a generic subagent does not show the band [143.89ms]
(fail) band: the band steps aside while the progress pane is the shown pane [126.43ms]
(fail) band: the band steps aside while a survey holds it [211.85ms]
(fail) band: a plan done on disk passes the band [198.05ms]
(fail) band: pressing a task row opens the pane focused on that task card [208.97ms]
(fail) band: pressing a fold line opens the pane focused with no card [245.71ms]
188 pass
 31 fail
sha256: 81f9a57363a7cb5747e886d919292572a17b9e7f6327d69bd8130ae66d540ee8  tests/band.test.tsx
note: band: planBand off / progressPanel off pass before the hook exists (regression guards, S7).

## T2: Write the auto-open and /progress tests (red)  2026-11-27
$ claude plugin test .
(fail) pane: by default the first task spawn opens nothing [138.99ms]
(fail) pane: the progress command brings a hidden pane to the front [73.51ms]
188 pass
 31 fail
sha256: ff1351121b79345a61a97b8a13a3403a3094d524ca9d86d2cc89da90981211ca  tests/progress-pane.test.tsx

## T5: Write the menu settings chip tests (red)  2026-11-27
$ claude plugin test .
(fail) menu layout: band and auto-open chips set their config keys [1.09ms]
188 pass
 31 fail
sha256: 9f5cfda7b9b8b6e2e4824466f5293315961e88f9e82da1da9748f7b2226f331b  tests/menu-layout.test.ts
changed: tests/menu-layout.test.ts: the settings-tab card list (keys, titles and row keys) now holds the Plan band and Open-progress-pane cards (A2), with the user's ok
