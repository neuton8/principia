## T1: Write the plain-names checks (red)  2026-12-07
$ bash tests/plain-names.test.sh
FAIL C1: line 2 of skills/lectures/SKILL.md is '', want 'name: lectures'
FAIL C2: skills/learning still exists
FAIL C3: skills/lectures holds '', want 'GLOSSARY-FORMAT.md LEARNING-RECORD-FORMAT.md MISSION-FORMAT.md RESOURCES-FORMAT.md SKILL.md '
FAIL C4: skills/lectures/SKILL.md lacks: ~/Documentos/learning/<slug>/ MISSION.md ./learning-records/ ./lessons/
FAIL C5: 1 hits naming skills/learning: THIRD_PARTY_NOTICES:3:skills/learning/ (SKILL.md, MISSION-FORMAT.md, LEARNING-RECORD-FORMAT.md,|
FAIL C6: the skills/lectures/ line appears 0 times, want 1;
FAIL C7: README.md has the rule 0 times, want 1
FAIL C8: docs/wiki/concepts.md '## The names' has the sentence 0 times, want 1
0 pass, 8 fail
$ bash tests/command-names.test.sh | grep '^FAIL'
FAIL S1.4: line 2 of skills/lectures/SKILL.md is '', want 'name: lectures'
sha256: 31ac7409e44fc1ce03aeb7b30c04178111eec201e907fd372c3a6ae11ed3ca64  tests/plain-names.test.sh
sha256: fa33076a26db354a92d1ca404bde33b6b520082f7947a367683b4f378bc86bf5  tests/command-names.test.sh
