// Minimal test helper for gjs -m tests: ok/FAIL lines, a summary, exit 1 on failure.
import System from 'system';

let pass = 0;
let fail = 0;

/**
 * Run one named case; a thrown error fails it.
 * @param {string} name
 * @param {() => void} fn
 */
export function test(name, fn) {
  try {
    fn();
    print(`ok ${name}`);
    pass += 1;
  } catch (e) {
    print(`FAIL ${name}: ${e.message}`);
    fail += 1;
  }
}

/**
 * Throw unless JSON.stringify(got) === JSON.stringify(want).
 * @param {*} got
 * @param {*} want
 * @param {string} [label]
 */
export function eq(got, want, label = '') {
  const g = JSON.stringify(got);
  const w = JSON.stringify(want);
  if (g !== w)
    throw new Error(`${label ? `${label}: ` : ''}got ${g}, want ${w}`);
}

/** Print the summary; exit 1 when any case failed. Call once, last. */
export function done() {
  print(`${pass} pass, ${fail} fail`);
  if (fail > 0)
    System.exit(1);
}
