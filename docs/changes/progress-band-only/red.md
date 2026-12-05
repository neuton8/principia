# Red record: progress-band-only

## T1: Write the band tests for the window, the list and the scroll (red)  2026-11-28
$ claude plugin test . 2>&1 | grep -E "band|pass|fail"
(fail) band model: a running row is spinner, ID, title, model and time
(fail) band model: rows go running, then waiting, then done, with their glyphs
(fail) band model: the list holds alerts, running, waiting this wave, other waiting, then done, with sub-lines
(fail) band model: the band is a header and the first seven list lines, with the range in the header
(fail) band model: eight failed tasks still make a band of eight lines, at any offset
(fail) band model: a running task whose only activity is done has no sub-line
(fail) band model: a blocked task with no reason has no sub-line
(fail) band model: a done task is one line that starts with the done glyph
(fail) band model: a failed task ends its row with ✗ FAILED
(fail) band model: a blocked task ends its row with ⚠ BLOCKED
(fail) band model: a killed task ends its row with ⊘ killed
(fail) band model: a task running past slowMs ends its row with ⚠ slow
(fail) band model: with slowMs null a long run has no marker
(fail) band model: a task respawned on opus after a sonnet attempt ends its row with ↻ opus
(fail) band model: a plan whose agents all ended keeps the band while approved
(fail) band model: a task with an agent presses its latest attempt, a task without one and a sub-line press nothing
(fail) band model: clampOffset keeps the offset within the list
(fail) band model: the header range follows the offset
(fail) band model: a new alert snaps the offset to the top, an unchanged set keeps it
(fail) band model: alertKeys names each alert row by task and marker, in band order
(fail) band model: at 80 columns a slow row carries model and time
(fail) band model: at 30 columns a failed row cuts the title and drops model and time
(fail) band: pressing a task row opens that agent in a view and nothing else
(fail) band: after a respawn a task row opens the latest attempt
(fail) band: a scroll of three rows moves the window and the header range
(fail) progress: the progress command hides the band, then shows it again
(fail) progress: a hidden band shows again for a plan at a different path
(fail) progress: a FAILED report keeps a hidden band hidden and toasts once
(fail) statusline: S10.1 with the band up the row does not repeat the plan text
22 band model tests fail (19 with `band: not implemented`, the rest on assertions); 3 band harness tests fail on assertions
sha256: c40f1df7ba00df3845ec69304f5b451e0be5bfb39b924bb4327e985e2a562166  tests/band.test.tsx

## T2: Write the progress hook tests without the pane (red)  2026-11-28
$ claude plugin test . 2>&1 | grep -E "progress:|pass|fail"
(fail) progress: autoOpenProgress on opens no pane
(fail) progress: the progress command opens no pane
(fail) progress: start closes a leftover progress pane, once
(fail) progress: the progress command hides the band, then shows it again
(fail) progress: a hidden band shows again for a plan at a different path
(fail) progress: a FAILED report keeps a hidden band hidden and toasts once
(fail) progress: the progress command with no plan says so
(fail) progress: planBand off tells the person where to turn it on
8 fail, all on assertions; the 8 moved tests pass
sha256: 0b57df61e96fc560abde790031d0421e9a5520452ea455e29950737752ccc3b0  tests/progress-hooks.test.tsx
changed: tests/progress-hooks.test.tsx: the leftover-pane test compares each close by id, since the engine also records the origin (user OK, 2026-11-28)

## T3: Write the menu tests for the band button and settings cards (red)  2026-11-28
$ claude plugin test . 2>&1 | grep -E "menu|pass|fail"
(fail) menu layout: progress tab card and rows
(fail) menu layout: progress pane off gives progress-off and no button
(fail) menu layout: settings tab cards, rows and note
3 fail, all on assertions (tests/menu.test.tsx had no pane label; unchanged)
sha256: ffe56a4be5e928a972c6ef63b69c2aff199a2730f34922b14717a1df3c4512f9  tests/menu-layout.test.ts
sha256: 79eb067232e3619bd59130fa0c601272434f9e9f284781d923eba5340991e1da  tests/menu.test.tsx

## T8: Write the status-row tests for the plan text beside the band (red)  2026-11-28
$ claude plugin test . 2>&1 | grep -E "statusline|pass|fail"
(fail) statusline: S10.1 with the band up the row does not repeat the plan text
1 fail, on an assertion; S10.2–S10.4 pass today, as their behaviour already holds
sha256: 2deb579ea4f01cd50be920750b1e4ac0ec31312d647d939b9a93cdf6ea065cca  tests/statusline.test.tsx
changed: tests/statusline.test.tsx: S10.2 calls /progress with the full CommandRunInput, removing a TS2345 warning (user OK, 2026-11-28)

Suite at the gate: 173 pass, 37 fail (19 `band: not implemented`, 18 assertions), no import, syntax or type error.
