## T1: Write the old-name and names-section test (red)  2026-12-07
$ bash tests/command-names.test.sh
ok S3.1 … ok S3.15 (the matcher cases)
FAIL S3.16: 125 lines still name an old command; first 10:
FAIL S1.1: line 2 of skills/ideas/SKILL.md is 'name: ideas', want 'name: propositions'
FAIL S1.2: line 2 of skills/constitution/SKILL.md is 'name: constitution', want 'name: laws'
FAIL S1.3: line 2 of skills/specify/SKILL.md is 'name: specify', want 'name: definitions'
FAIL S1.4: line 2 of skills/learning/SKILL.md is 'name: learning', want 'name: lectures'
FAIL S1.5: hooks/progress/index.tsx has 0 lines "const COMMAND = 'momentum'", want 1
FAIL S4.1: docs/wiki/concepts.md has 0 '## The names' headings, want 1
FAIL S4.2: names section lists '', want '/definitions /laws /propositions /momentum /lectures /principia /grill'
FAIL S4.3: README.md has 0 links to wiki/Concepts#the-names, want 2
FAIL S4.4: the names section is empty
15 pass, 10 fail
sha256: a1552a4a3afdc18bdfe4956f8ab4d11e7ba4003ff45d97729792b9ce4830ac1e  tests/command-names.test.sh

## T2: Point the existing tests at the new names (red)  2026-12-07
$ claude plugin test .
(fail) agent rows: /momentum hiding the band gives the rows back
(fail) menu: the progress chip runs /momentum
(fail) the system prompt carries the orchestration section, last and session-scoped
(fail) progress: session start registers momentum and lists docs/changes
(fail) progress: the momentum command hides the band, then shows it again
(fail) progress: a hidden band shows again for a plan at a different path
(fail) progress: a FAILED report keeps a hidden band hidden and toasts once
(fail) progress: the momentum command with no plan says so
(fail) statusline: S10.2 after /momentum the row shows the plan text
 205 pass
 9 fail
Ran 214 tests across 12 files.
$ bash tests/backlog-check.test.sh
FAIL S6.1: skills/ideas/SKILL.md missing or its frontmatter is not name, description, disable-model-invocation, argument-hint
24 pass, 1 fail
$ bash tests/hook-guard.test.sh
4 pass, 0 fail
Note: the orchestrator split T2's `not.toContain('/specify')` in tests/principia.test.ts into `'/' + 'specify'`, with a comment, because S3.16 of tests/command-names.test.sh flags the literal and could never pass; the assertion is unchanged.
sha256: 533cafd55a4e0bc9856af42568fbda05fab192f05017952a1e4658ba8353b55c  tests/backlog-check.test.sh
sha256: 3ac70f7519cc87b92868b44e45848bb7b73e7c0b2b4aff9430b76332a883ed03  tests/hook-guard.test.sh
sha256: 35e17969df8cdf2fc9c822afb9bb4c4b16f967d677b54bdfa06a18b92ec6076a  tests/progress-hooks.test.tsx
sha256: 9e5a9bd405fc79eee03a91ff5d762d647471a8aaab40590e9043288048ccdfdc  tests/band.test.tsx
sha256: af195cfe2cff7ae6f15f2c7b4837225f234f689cbcab61421c4c3a46bd9c22f6  tests/statusline.test.tsx
sha256: 304dc56ed5cc6bab2b3bea44164204be39bbbbb040d761bda6e36b7e09b4431f  tests/menu.test.tsx
sha256: 79d3b81c993be5b751aeb39f86975389d866399a19446a91b4cabc3c94c25995  tests/title-hooks.test.ts
sha256: 5f79a0200e7b8dee70b17695df6dee3e9690408005affcbee2ea729c223659b8  tests/title-model.test.ts
sha256: 9d2763488e30bcfc371601216acf48246eefcd78ad23dfda2119a2bbe83db814  tests/principia.test.ts
