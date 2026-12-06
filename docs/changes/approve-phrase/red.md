## T1: Test the approve phrase (red)  2026-12-06
$ claude plugin test .
(fail) the system prompt carries the orchestration section, last and session-scoped
  AssertionError: expect(received).toMatch()
  Expected: /"approve the plan" or "implement the plan" executes nothing/
(pass) momentOf: green from the start, characterization case C3 (A1)
 213 pass
 1 fail
sha256: 59871bc7fd2a9fc7ed58d404f8f54706af504b0aa2a00780c1d41af5a7b322e5  tests/principia.test.ts
sha256: a8b26cf3d878e059c7b3f6eda79a4ca86c0767cf8a191f7eb616c319aa52d6d6  tests/title-model.test.ts
