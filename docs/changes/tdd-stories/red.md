## T5: Expect red.md in the plan-approval reminder (red)  2026-11-20
$ claude plugin test . 2>&1 | grep -E '^\(fail\)|^ *[0-9]+ (pass|fail)$'
(fail) an approved plan carries the orchestrate reminder
  AssertionError: expect(received).toBe()  Expected: true  Received: false
 171 pass
 1 fail
sha256: bb8351f9c6d81e8bf8fdbd32a1d0ed0be888517f68f6e62ccd515464a9d4f779  tests/principia.test.ts
