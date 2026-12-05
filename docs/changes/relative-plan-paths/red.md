# Red record: relative-plan-paths

## T1: Write the check-paths, gate-form and grill-text tests (red)  2026-12-05
$ bash tests/plan-paths.test.sh
FAIL S1.1: exit 99, stdout ''
FAIL S1.2: exit 99, stdout ''
FAIL S1.3: exit 99, stdout ''
FAIL S1.4: exit 99, stdout ''
FAIL S1.5: exit 99, stdout ''
FAIL S1.6: exit 99, stdout ''
FAIL S1.7: exit 99, stdout ''
FAIL S1.8: exit 99, stdout ''
FAIL S1.9a: exit 99, stderr 'check-paths: not implemented'
FAIL S1.9b: exit 99, stderr 'check-paths: not implemented'
FAIL S3.1: exit 1 for 'bash <abs path of skills/ideas>/backlog.sh -b <root>/docs/BACKLOG.md ready': bash: line 1: abs: No such file or directory
FAIL S3.2: exit 1, stderr 'bash: line 1: abs: No such file or directory'
FAIL S5.1: <repo>/skills/grill/PLAN-FORMAT.md:151:  - `/absolute/path/to/file` (create | modify | read)
FAIL S5.2: 0 lines in PLAN-FORMAT.md
0 pass, 14 fail
sha256: 1dc06d1c655587dd3ee270077d418ea3ec05d9e69a41adaf415e27d12adb2a5d  tests/plan-paths.test.sh

## T2: Write the PRINCIPIA_ROOT hook tests (red)  2026-12-05
$ claude plugin test .
(fail) S2.1 session start sets PRINCIPIA_ROOT to the plugin folder: Expected: 1, Received: 0
(fail) S2.2 a failing env.set never blocks session start: Expected: 1, Received: 0
212 pass, 2 fail
sha256: 8b3865ebab0d4a3deb75dabff68c7a5db440a47af47067dde42e0b93d1a2bac0  tests/principia.test.ts
Changed after red, with the user's ok: line 197 reads import.meta.url through a cast, (import.meta as { url: string }).url, because the plugin's types do not declare it and claude plugin validate warned TS2339. No test or expected value changed.

## T3: Write the overlap characterization tests (green)  2026-12-05
Green by design (A3): overlap already strips the root from plan paths.
$ bash tests/backlog-script.test.sh
ok I19-S4.1
ok I19-S4.2
19 pass, 0 fail
sha256: 2f81e134b7fa44269c69825ee79443c1171559534ebde47623ac105b68876449  tests/backlog-script.test.sh
