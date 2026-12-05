## T1: Write the in-words checker fixtures, test and stub (red)  2026-11-22
$ bash tests/in-words-check.test.sh
FAIL S6.1: exit 3, output check-in-words: not implemented
FAIL S6.2: exit 3, output check-in-words: not implemented
FAIL S6.3: exit 3, output check-in-words: not implemented
FAIL S6.4: exit 3, output check-in-words: not implemented
FAIL S6.5: exit 3, output check-in-words: not implemented
FAIL S6.6: exit 3, output check-in-words: not implemented
FAIL S6.7: exit 3, output check-in-words: not implemented
FAIL S6.8: no argument exit 3, missing file exit 3, both must be 2
0 pass, 8 fail
sha256: cc695a929cb716471fb4f99d070fc6f2d429157e5810266216023c6018aecf7f  tests/in-words-check.test.sh
sha256: 2cdb9aa1996bdafcede6d9840529a2b27ee3fc2a3da687c1596a903fa658f4f2  tests/fixtures/in-words/iw-01-complete.md
sha256: 4ce7338b4c46066df0c671ac9a1d90cfce2897fb8b924a14ffdfb01dd2b77f92  tests/fixtures/in-words/iw-02-missing.md
sha256: 0f813428d19e1dedf484279a89ae0595b20cc8e610503a586f3b767224a3f353  tests/fixtures/in-words/iw-03-glued.md
sha256: d58c61dc76d9eee296156b528d7eae82bacd3b4dbebd390c46fa8814803bfae0  tests/fixtures/in-words/iw-04-after-source.md
sha256: f439ab228b43f6b68548c9a61f89f33e38a017c256c58b6b5ed63cf8547762c5  tests/fixtures/in-words/iw-05-adjacent.md
sha256: 184878a11cf327ec570d2b60c3569c7ea220fc0958b103c47060f372ce22d6fe  tests/fixtures/in-words/iw-06-one-line.md
sha256: b2ec6e4ad6f67841e7da89ca134529a658cc6057b609cd92a7834c9978304a20  tests/fixtures/in-words/iw-07-no-equations.md
