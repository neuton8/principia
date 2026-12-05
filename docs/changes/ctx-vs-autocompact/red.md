# Red record: ctx-vs-autocompact

## T1: Write the cases as tests (red)  2026-11-26
$ claude plugin test . 2>&1 | grep -E '\((pass|fail)\).*(contextPercent|C1|C5|C8)|[0-9]+ (pass|fail)'
(fail) statusline model: contextPercent C1 tokens over the auto-compact threshold
(fail) statusline model: contextPercent C2 no threshold uses the breakdown percentage
(fail) statusline model: contextPercent C3 no breakdown uses the engine percent
(fail) statusline model: contextPercent C4 an empty reading is 0
(fail) statusline model: contextPercent C5 past the threshold exceeds 100
(fail) statusline model: contextPercent C6 falls back to breakdown tokens when tokens are missing
(fail) statusline model: contextPercent C7 a zero threshold is not usable
(fail) statusline: C1 the row measures ctx against the auto-compact threshold
(fail) statusline: C8 a failing breakdown call falls back to the plain figures
  contextPercent C1-C7: Error: contextPercent: not implemented
  statusline: C1: AssertionError: expect(received).toBeDefined() (' 90%')
  statusline: C8: AssertionError: expect(received).toContain() Expected: containing "summary" Received: ["none"]
 175 pass
 9 fail
sha256: f71c53af1b76944b8ee77e5f9b6a5dcb755aa2757185f0d37755c7b749681f90  tests/statusline-model.test.ts
sha256: 45aec356814754469be5adc921273d42ac193cc828e5a46402a3389bbefc16e6  tests/statusline.test.tsx
changed: tests/statusline.test.tsx: type-only cast of the usage stub's context to SessionContextUsage (TS2345), user's ok
