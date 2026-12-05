# Red record: session-deck

Wave 2 gate, 2026-12-03. Every test ran against its stub and failed for the right reason: each gjs case on `not implemented`, each install case on the stub's exit 3. No SyntaxError, no import error.

```
== sessions
0 pass, 9 fail
== transcript
0 pass, 8 fail
== rules
0 pass, 16 fail
== rows
0 pass, 6 fail
== timers
0 pass, 3 fail
== windows
0 pass, 5 fail
== install
0 pass, 6 fail
```

Frozen test files (check from the repo root with `grep '^sha256: ' docs/changes/session-deck/red.md | sed 's/^sha256: //' | sha256sum -c --quiet`):

sha256: 44d91002f4a199d814b40fd79fc4d72da346d3faf6c4d402ec96cd5b0b837967  tests/deck/sessions.test.js
sha256: ea18de0c101ef02964467a184fd824300ec4a3ea44e2761524c563877c6095fd  tests/deck/transcript.test.js
sha256: 4d8e38d005027c88c20b6f9a3be7e650455e4396cca6bae5951385430b013b82  tests/deck/rules.test.js
sha256: 60d91647ce40edb45a517a9d72690e6e0134df54db33490a7bef5321acee854c  tests/deck/rows.test.js
sha256: ada58d3fb8ddebe07718f9a93ce0c71cb246af710112ac24326f9995d67447c2  tests/deck/timers.test.js
sha256: f8d5d5f5625a9b26762645f3f5875c4bfa7f87a4e7b00c6adbd3bbb0a2d622cc  tests/deck/windows.test.js
sha256: 604293248db08275971d2c16de96febfcd98bc1138ff4c87f3da812a0d8406ca  tests/deck-install.test.sh
