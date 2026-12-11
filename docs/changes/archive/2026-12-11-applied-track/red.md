# Red record: applied-track

## T1: Write the applied-track checks (red)  2026-12-11
$ bash tests/applied-track.test.sh
FAIL A1: skills/lectures/NUMBERS-FORMAT.md missing
FAIL A2: skills/lectures/NUMBERS-FORMAT.md lacks: [- From: ] [- Predicted: ] [- Theory: ] [- Defaults: ] [- Status: ] [`owed`] [`taught (lesson NNNN)`] [`defended (LR-NNNN)`]
FAIL A3: template headings are [## Why|## Success looks like|## Constraints|## Out of scope|]
FAIL A4: skills/lectures/SKILL.md lacks: [## Track] [`./applied/`] [`NUMBERS.md`] [[NUMBERS-FORMAT.md](./NUMBERS-FORMAT.md)] [`! <command>`] [`taught (lesson NNNN)`] [`defended (LR-NNNN)`] [`Applied: <computation> on <data>`] [Theory-first] [- Track: left unwritten at the user's request (YYYY-MM-DD).]
FAIL A5: headings after section 3 are [## 3. Starting a new workspace|## The workspace|## Philosophy|]
FAIL A6: docs/wiki/commands.md /lectures section lacks: [`NUMBERS.md`] [`applied/`] [`## Track`]
FAIL A7: docs/wiki/pipelines.md lacks: [heading] [table row] [`applied/`] [`NUMBERS.md`]
FAIL A8: README.md /lectures row lacks [theory-first or from your own problem and data]
FAIL A9: lacks "version": "0.29.0": .claude-plugin/plugin.json .claude-plugin/marketplace.json
0 pass, 9 fail
$ bash tests/plain-names.test.sh | grep -E '^FAIL|pass,'
FAIL C3: skills/lectures holds 'GLOSSARY-FORMAT.md LEARNING-RECORD-FORMAT.md MISSION-FORMAT.md RESOURCES-FORMAT.md SKILL.md ', want 'GLOSSARY-FORMAT.md LEARNING-RECORD-FORMAT.md MISSION-FORMAT.md NUMBERS-FORMAT.md RESOURCES-FORMAT.md SKILL.md '
25 pass, 1 fail
sha256: 4bc272a2144c5081c6f91c9fb519c31be06459cb154740ce5fe7188d1cccc598  tests/applied-track.test.sh
sha256: b7f0d419cf9fe53b99a2d0ced42e207b09cbf1a0337d0a549ddbac7a86702ee2  tests/plain-names.test.sh
