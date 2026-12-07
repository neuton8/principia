# Red record: change-layout

## T1: Write the changes.sh tests (red)  2026-12-07
$ bash tests/changes-script.test.sh
FAIL S1 git root from a subfolder: exit 99, out [], want exit 0, [/tmp/tmp.hVrtXYlCi3/h/R]
FAIL S1 git wins over a marker above: exit 99, out [], want exit 0, [/tmp/tmp.wu5CLjpH2B/h/P/R]
FAIL S1 marker docs/changes, no git: exit 99, out [], want exit 0, [/tmp/tmp.JBOQ0nchir/h/P]
FAIL S1 marker docs/BACKLOG.md, no git: exit 99, out [], want exit 0, [/tmp/tmp.flW5oHbxcv/h/P]
FAIL S1 nearest marker wins: exit 99, out [], want exit 0, [/tmp/tmp.3KavW2DjZX/h/P/Q]
FAIL S1 no marker, no git: exit 99 (want 3), choices 0, tree unchanged yes, out []
FAIL S1 never above HOME: exit 99, want 3 (out [])
FAIL S2 path of a prototype: exit 99, out [], want exit 0, [prototypes/s/a.html]
FAIL S2 path of a note: exit 99, out [], want exit 0, [docs/changes/s/notes/handoff.md]
FAIL S2 path of the plan: exit 99, out [], want exit 0, [docs/changes/s/plan.md]
FAIL S2 clean folder: exit 99, want 0 (out [])
FAIL S2 loose file at the top: exit 99, want 1 (out [])
FAIL S2 binary in the docs: exit 99, want 1 (out [])
FAIL S2 binary inside notes: exit 99, want 1 (out [])
FAIL S2 text prototype in the docs: exit 99, want 1 (out [])
FAIL S2 proposal folders: exit 99, want 0 (out [])
FAIL S2 paused interview, no plan yet: exit 99, want 0 (out [])
FAIL S3 fresh repo: exit 99, out [], want exit 0, [unset]
FAIL S3 yes: lfs on exit 99, attr [prototypes/s/x.mp4: filter: unspecified], status exit 99 []
FAIL S3 png too: lfs on exit 99, attr [prototypes/s/a.png: filter: unspecified]
FAIL S3 no: lfs off exit 99, check-ignore exit 1, status exit 99 []
FAIL S3 text untouched: lfs on exit 99 attr [prototypes/s/a.html: filter: unspecified], lfs off exit 99 check-ignore exit 1
FAIL S3 outside prototypes untouched: lfs on exit 99, attr [art/a.png: filter: unspecified]
FAIL S3 idempotent: lfs on exits 99 and 99, .gitattributes missing
FAIL S3 git-lfs missing: exit 99 (want 4), .gitattributes missing
FAIL S3 no git: exit 99 (want 3), .gitattributes missing
FAIL S4 both trees move: exit 99 (want 0), archived files or old folders not as expected
FAIL S4 links rewritten: exit 99 (want 0), archived plan line not [see prototypes/archive/2026-12-07-s/a.png and docs/changes/archive/2026-12-07-s/tree.md]
FAIL S4 no prototypes: exit 99 (want 0), docs archived or prototypes folder absent not as expected
FAIL S4 ignored binaries move too: exit 99 (want 0), prototypes/archive/2026-12-07-s/x.mp4 missing
FAIL S4 target exists: exit 99 (want 1), docs/changes/s/plan.md kept
FAIL S4 other changes untouched: exit 99 (want 0), checksums of change t same
FAIL S5 list only: exit 99 (want 0), out [], want [docs/changes/s/plan.md
FAIL S5 delete: exit 99 (want 0), s folders gone and t kept not as expected
FAIL S5 unknown slug: exit 99 (want 1), nothing may be deleted
ok S7 IDs in old archives
FAIL S7 no sweep: exit 99 (want 0), docs/changes/old/plan.md kept
1 pass, 36 fail
sha256: 961383999cab132aacbc4b66f5816f7ea53c6d69aa6167e132988df9dfc2ad19  tests/changes-script.test.sh

## T2: Write the plan-format test (red)  2026-12-07
$ bash tests/plan-format.test.sh
FAIL S4 classic Closing: classic Closing cell has no 'changes.sh" archive': 'final checks, frozen-test hashes and manual checklist, `status: done`, commit (no a…
FAIL S4 SDD Closing: SDD Closing cell 'all seven steps |', step 6 '6. Set `status: done` in this file, then `mkdir -p docs/changes/archive && mv docs/changes/ac…
FAIL S4 commit names both archives: Commit row has no 'prototypes/archive/': '| Commit | always; the paths come from every task's Files | always; the paths come…
FAIL S4 wave gate checks the layout: PLAN-FORMAT.md has no 'changes.sh" check <slug>'
0 pass, 4 fail
sha256: a78dc33fc30fddcf14dd8a3494bed781a1624c6197b4ba1510290cacceae7569  tests/plan-format.test.sh

## T3: Write the hook root tests (red)  2026-12-07
$ claude plugin test .
(fail) progress root: git root from a subfolder
(fail) progress root: git wins over a marker above
(fail) progress root: marker docs/changes
(fail) progress root: marker docs/BACKLOG.md
(fail) progress root: nearest marker wins
(fail) title root: a board above the git root is not read
 218 pass
 6 fail
sha256: 6cb58a05717f48ef3eb2bffbb85ba9e867d6687355b065ce601955afd8279a69  tests/progress-hooks.test.tsx
changed: tests/progress-hooks.test.tsx: the world mocks of fs.stat and fs.list gain size and isLink, which FsStat and FsEntry require (TypeScript warnings in claude plugin validate); no assertion changed (user's ok, 2026-12-07)
sha256: ee96256772d394881654a8968a6fb844818a681984f2f651d0bd19dfb984945e  tests/title-hooks.test.ts
changed: tests/title-hooks.test.ts: the world mocks of fs.stat and fs.list gain size and isLink, which FsStat and FsEntry require (TypeScript warnings in claude plugin validate); no assertion changed (user's ok, 2026-12-07)
