import type { Cause, Finding, TestSummary } from './types.js';

// Order matters: specific patterns come before the general timeout pattern.
const rules: { cause: Cause; pattern: RegExp }[] = [
  { cause: 'locator', pattern: /strict mode violation|element is not attached/i },
  { cause: 'network', pattern: /net::ERR_|ECONNRESET|ECONNREFUSED|ETIMEDOUT|socket hang up/i },
  // Playwright assertion errors also mention a timeout. A received value means the element was
  // there with the wrong content, which points to data rather than timing.
  { cause: 'data-or-state', pattern: /^\s*Received[^:\n]*:[ \t]+(?!<element\(s\) not found>)\S/m },
  { cause: 'timing', pattern: /timeout|timed out|timedOut/i },
  { cause: 'data-or-state', pattern: /expect\(.*\)/i },
];

const suggestions: Record<Cause, string> = {
  timing: 'Wait for a visible result with a web-first assertion, and remove fixed sleeps.',
  network: 'Mock the unstable dependency, or wait for the specific response the test needs.',
  locator: 'Use a unique role, label or test id, and check whether the page re-renders.',
  'data-or-state': 'Give each test its own data, and check for shared state or test order.',
  unknown: 'Open the trace for a failed attempt and compare it with a passing one.',
};

export function classify(test: TestSummary): Finding {
  const text = test.errors.join('\n');
  const cause = rules.find((r) => r.pattern.test(text))?.cause ?? 'unknown';
  return { ...test, cause, suggestion: suggestions[cause], source: 'rules' };
}
