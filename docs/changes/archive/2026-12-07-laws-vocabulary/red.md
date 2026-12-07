## T1: Write the laws-folder checks (red)  2026-12-07
$ bash tests/plain-names.test.sh
ok C1
ok C2
ok C3
ok C4
ok C5
ok C6
ok C7
ok C8
FAIL L1: line 2 of skills/laws/SKILL.md is '', want 'name: laws'
FAIL L2: skills/constitution still exists
FAIL L3: skills/laws holds '', want 'CONSTITUTION-FORMAT.md PRINCIPLES.md SKILL.md '
ok L4
FAIL L5: 5 hits naming the old folder: docs/wiki/concepts.md:93:Full texts, Checks and the reason for each: `skills/constitution/PRINCIPLES.md`.|skills/grill/PLAN-FORMAT.md:283:In classic mode the commit policy comes from the project's AGENTS.md/CLAUDE.md, or by default the commit block described in `../constitution/CONSTITUTION-FORMAT.md` (Principles principia parses).|skills/grill/SDD.md:18:1. The Constitution and Commands sections of `AGENTS.md`. Note its version (for the plan's `constitution:` field) and whether it has the git, theory and trivial principles of `../constitution/CONSTITUTION-FORMAT.md`.|skills/grill/THEORY.md:36:8. **Approve.** Run `bash <this skill's base directory>/check-in-words.sh docs/theory/<topic>.md`; while it prints anything, the doc is not ready: fix the paragraphs and run it again. Set the status line to `Approved YYYY-MM-DD`. Commit the doc on its own, per the git principle of the constitution (see `../constitution/CONSTITUTION-FORMAT.md`, Principles principia parses), with the message `docs(theory): add <topic>` or `docs(theory): revise <topic>`, before the plan. Then grilling resumes: the plan's `## Theory` maps every equation to its requirement, function and test, and its `## Tolerances` fixes every rtol/atol and every seed and acceptance band before any code task runs. Done when the commit block is posted (or the commit exists, when the constitution lets agents commit).|skills/specify/SKILL.md:12:If `AGENTS.md` has no `## Constitution (v` line, say in one line that `/laws` comes first in the SDD flow, and continue. Commits then use the default commit block of [CONSTITUTION-FORMAT.md](../constitution/CONSTITUTION-FORMAT.md) (git principle).|
FAIL L6: 0 occurrences (want at least 5); missing files:
9 pass, 5 fail
$ bash tests/command-names.test.sh | grep '^FAIL'
FAIL S1.2: line 2 of skills/laws/SKILL.md is '', want 'name: laws'
sha256: a8b43550dc62f5e9f1d1bba45056915ae9e66c53cda77b36c5832219a63ff575  tests/plain-names.test.sh
sha256: 479215321199ad966e50560dd2a9fc6a2689d4bfc3b1a8437d13d91e0fc0efce  tests/command-names.test.sh
