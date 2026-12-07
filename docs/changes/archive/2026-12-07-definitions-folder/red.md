## T1: Write the definitions-folder checks (red)  2026-12-07
$ bash tests/plain-names.test.sh
ok C1
ok C2
ok C3
ok C4
ok C5
ok C6
ok C7
ok C8
ok L1
ok L2
ok L3
ok L4
ok L5
FAIL L6: 4 occurrences (want at least 5); missing files:
FAIL D1: line 2 of skills/definitions/SKILL.md is '', want 'name: definitions'
FAIL D2: skills/specify still exists
FAIL D3: skills/definitions holds [], want [DECISIONS-FORMAT.md SKILL.md SPEC-FORMAT.md ids.sh ]
ok D4
FAIL D5: 17 hits naming the old folder: THIRD_PARTY_NOTICES:6:the decision-record criteria in skills/specify/DECISIONS-FORMAT.md from the|docs/wiki/concepts.md:127:- New IDs come from `skills/specify/ids.sh take`, which holds a lock and records each ID in `.git/principia/ids.log`, so chats in one folder, in plan mode or in other worktrees never take the same one. Abandoned IDs leave gaps. `ids.sh check` reports any ID defined twice; it runs at wave 0 and at Closing.|skills/grill/PLAN-FORMAT.md:107:<Line rules, ID allocation and how the delta is applied: `../specify/SPEC-FORMAT.md`. One `Area:` block per touched area; an empty subsection reads `none`.>|skills/grill/PLAN-FORMAT.md:111:<The full text of each D-entry, with its allocated ID, in the format of `../specify/DECISIONS-FORMAT.md`. Or: "None: no decision met all three criteria.">|skills/grill/PLAN-FORMAT.md:185:4. Decision records present: `grep -c '^## D-14:' docs/DECISIONS.md` → 1; then `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/specify/ids.sh" check` → exit 0, no output.|skills/grill/PLAN-FORMAT.md:279:**ID check (SDD mode).** The first row of `## Execution waves` is `| 0 | none | `bash "${PRINCIPIA_ROOT:?principia is not loaded}/skills/specify/ids.sh" check` exits 0; on exit 1 print its output, dispatch nothing, and ask the user to renumber this plan's IDs |`. With a backlog card, both commands go in that one row: `backlog.sh start` first, then `ids.sh check`.|skills/grill/SDD.md:3:`/grill` reads this file in full in an SDD project, together with `../specify/SPEC-FORMAT.md`; in classic mode it reads only `## Lanes`, minus the delta and the constitution. Paths are relative to this skill's base directory.|skills/grill/SDD.md:52:The delta follows `../specify/SPEC-FORMAT.md` (Requirement lines, IDs, Changing the spec) and sits in the plan's `## Spec delta` (`./PLAN-FORMAT.md`).|skills/grill/SDD.md:54:- Take each new R-ID, D-ID and C-ID with `bash ../specify/ids.sh take <kind> <count> <slug>` when you write the delta (`../specify/SPEC-FORMAT.md`, IDs); the ledger reserves them at once, for every chat and worktree. In plan mode this is allowed: say in one line that it writes only under `.git/principia/`. If the harness refuses it, write `R-<PFX>-new<n>` / `D-new<n>` placeholders and run `take` right after approval, before writing `docs/changes/<slug>/`.|skills/grill/SDD.md:55:- Each line states behaviour only. The reason goes into the plan's `## Decision records` when it meets the three criteria of `../specify/DECISIONS-FORMAT.md`, otherwise nowhere. Equations go to the theory doc and the line cites them.|
FAIL D6: 0 occurrences (want at least 17); missing files:
14 pass, 6 fail
$ bash tests/command-names.test.sh | grep '^FAIL'
FAIL S1.3: line 2 of skills/definitions/SKILL.md is '', want 'name: definitions'
sha256: 981617c59ef7a3ac679529f64393b39aa111274389e1d4c301e164ad84784fe7  tests/plain-names.test.sh
sha256: 6a5cc972086bd4efafd8868d74cccf59c9b72bb422efd3ad84afcc0e6a81e918  tests/command-names.test.sh
