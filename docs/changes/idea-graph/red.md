# Red record: idea-graph

## T1: Write the arrow tests for the board check (red)  2026-11-30
$ bash tests/backlog-check.test.sh; echo exit=$?
FAIL S1.1: exit 1, output tests/fixtures/backlog/g-ship.md:18: malformed card
FAIL S1.2: exit 1, output tests/fixtures/backlog/g1-02-touches.md:18: malformed card
FAIL S1.3: exit 1, output tests/fixtures/backlog/g1-03-unknown.md:18: malformed card
FAIL S1.4: exit 1, output tests/fixtures/backlog/g1-04-self.md:18: malformed card
FAIL S1.5: exit 1, output tests/fixtures/backlog/g1-05-cycle.md:19: malformed card
FAIL S1.6: exit 1, output tests/fixtures/backlog/g1-06-no-label.md:18: malformed card
FAIL S1.7: exit 1, output tests/fixtures/backlog/g1-07-needs-dropped.md:17: malformed card
FAIL S1.8: exit 1, output tests/fixtures/backlog/g1-08-executing-ideas.md:7: malformed card
FAIL S1.9: exit 1, output tests/fixtures/backlog/g1-09-touches-no-files.md:18: malformed card
16 pass, 9 fail
sha256: 135e8464f4f9e88e42d19e26477bc1242efd9132d81cae5a7ffeb7b937c808e3  tests/backlog-check.test.sh
sha256: b55bf6877a1c86b44ff342b4bd8e19d21d6e1d701e6cd6fd841a635acee4de47  tests/fixtures/backlog/g-ship.md
sha256: 8ff93e15046cfecf3adca49d220a1e006236a9006e252722ede6988f632b9a8d  tests/fixtures/backlog/g1-02-touches.md
sha256: 1bf373f2543353466e5cfe0bf2726d183527712d121456792a69d09f187e1a9c  tests/fixtures/backlog/g1-03-unknown.md
sha256: b92139da4a1c0d026615e2ec8cd2443200489e3c3530ee1a8b3caf61ddb8ebe8  tests/fixtures/backlog/g1-04-self.md
sha256: 6a4d525ba1ef3896e257cf5048c2f6dc202ed982145d15fc0e27d665b6223d9a  tests/fixtures/backlog/g1-05-cycle.md
sha256: 38ab109a400ea5af48d583bbb04159a72c1e92007db1bce4ee8665d49e6c4e54  tests/fixtures/backlog/g1-06-no-label.md
sha256: 311d46da1f5edf58065104a8fbf314f77ed0b136cbaa758fa7a3d3e9a08b1477  tests/fixtures/backlog/g1-07-needs-dropped.md
sha256: 7cd75f08aa608f080b0d626f2f6b5ad1809a91927a93d58054a5d97e1b67d13b  tests/fixtures/backlog/g1-08-executing-ideas.md
sha256: ed08e2f0f490219727cc42cc0cd2aab501b29f6d0ca7c1d7c9a651e52d857e66  tests/fixtures/backlog/g1-09-touches-no-files.md

## T2: Write the backlog.sh tests and stub (red)  2026-11-30
$ bash tests/backlog-script.test.sh; echo exit=$?
FAIL S2.1: exit 99, stdout '', last Ideas card '- [ ] **I-15** Add the intro cinematic #source/user #created/2026-11-30'
FAIL S2.2: ids '', 7 cards
FAIL S2.3: exit 99, board changed or not: same
FAIL S3.1: exit 99, stdout differs: 
FAIL S3.2: move exit 99, ready exit 99, first line ''
FAIL S3.3: exit 99, stdout ''
FAIL S4.1: exit 99, stdout ''
FAIL S4.2: exit 99, stdout ''
FAIL S4.3: exit 99, I-13 line '- [ ] **I-13** Model the astronaut in 3D #source/user #created/2026-11-30 #plan/docs/changes/astronaut-model'
FAIL S4.4: exits 99 99 99, I-14 in '## Planned' line '- [ ] **I-14** Make Leo leave the ship #source/user #created/2026-11-30 #plan/docs/changes/leo-leaves-ship #executing/2026-11-30', tags 15=no 12=no
FAIL S4.5: exits 99 99, I-14 in '## Planned', executing tag on I-14: yes
FAIL S4.6: release exit 99, start exits 99 99, 1 executing tags
FAIL S4.7: exit 99, stdout ''
FAIL S5.1: exit 99, stdout ''
FAIL S5.2: exit 99, stdout ''
FAIL S5.3: exit 99, stdout ''
FAIL S5.4: exit 99, stdout ''
0 pass, 17 fail
sha256: b4916b59c5a5a16ee5f6533cadc86ebddf48fae18ea49bcc36c533e36b8efda1  tests/backlog-script.test.sh
sha256: b93fe041f3955098959284292ef09eb5f0870ae3f381ae3e56d498bfeda8daf5  tests/fixtures/backlog/g-gate.md
sha256: 10b1c1e0ceaec4250aa928c9e67641b4ccd109daee40801b384119d93a047d85  tests/fixtures/backlog/plans/a/plan.md
sha256: 62c14f324f56c692d53f01f2b527bebffcff9fcca8e77595d0bdf61cfb96f982  tests/fixtures/backlog/plans/b/plan.md
sha256: e78c36f1688e0a1c02eb69400dac7947fc8e2b8b175199749c54081d4de9dc78  tests/fixtures/backlog/plans/c/plan.md
sha256: 1274c8fa9af70c26232d9360b19b362f463bf9f96fc1fe73be694f961c815d74  tests/fixtures/backlog/plans/d/plan.md
