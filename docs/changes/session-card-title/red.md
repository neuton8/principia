# Red record: session-card-title

## T1: Write the title model tests and stubs (red)  2026-12-04
$ claude plugin test .
(fail) formatTitle: Error: not implemented
(fail) momentOf: Error: not implemented
(fail) cardTitleOf: Error: not implemented
(fail) planCardsOf: Error: not implemented
(fail) addedCardOf: Error: not implemented
201 pass, 11 fail (the other 6 are T2's), Ran 212 tests across 12 files
sha256: 432875b502c4aa50b0eebd2465927a32487cb42d3cad45773989fda982fd091d  tests/title-model.test.ts

## T2: Write the title hook tests, stub the module and wire it in (red)  2026-12-04
$ claude plugin test .
(fail) S2: /grill I-NN names the session after the card: Expected "I-18 grill: Rename the Claude session to recall the card it…", Received undefined
(fail) S3: implement <plan> names the session after the plan cards: Expected "I-18 exec: Name sessions after their card", Received undefined
(fail) S4: /grill <plan> names the session after the plan cards: Expected "I-18 grill: Name sessions after their card", Received undefined
(fail) S5: a card a free-text grill adds is named once, by the main loop: Expected [{command: 'rename', …}], Received []
(fail) S6: a refused rename lands at the next prompt: Expected "I-19 grill: Add offline sync", Received undefined
(fail) S7: a moment overwrites any name, and only the moments rename: Expected "I-18 grill: Rename the Claude session to recall the card it…", Received undefined
201 pass, 11 fail (the other 5 are T1's), Ran 212 tests across 12 files
sha256: 5d57e8e4cd60184b29d567fa74a5dd11563f0beb5bcad7f3a216d108ef25dd45  tests/title-hooks.test.ts
