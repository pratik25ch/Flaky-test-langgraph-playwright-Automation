import type { TestRun, TestSummary } from './types.js';

/**
 * Splits unstable tests into two groups:
 * - flaky: passed at least once and failed at least once, across runs or retries
 * - broken: failed in every run, so it needs a fix rather than a stability review
 */
export function detect(reports: TestRun[][]): { flaky: TestSummary[]; broken: TestSummary[] } {
  const byId = new Map<string, TestRun[]>();
  for (const run of reports.flat()) byId.set(run.id, [...(byId.get(run.id) ?? []), run]);

  const flaky: TestSummary[] = [];
  const broken: TestSummary[] = [];
  for (const [id, runs] of byId) {
    const unstable = runs.filter((r) => r.errors.length > 0);
    if (unstable.length === 0) continue;
    const summary = {
      id,
      runs: runs.length,
      unstableRuns: unstable.length,
      errors: [...new Set(unstable.flatMap((r) => r.errors))],
    };
    (runs.some((r) => r.passed) ? flaky : broken).push(summary);
  }
  flaky.sort((a, b) => b.unstableRuns / b.runs - a.unstableRuns / a.runs);
  return { flaky, broken };
}
