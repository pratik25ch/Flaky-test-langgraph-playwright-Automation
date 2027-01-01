import { stripVTControlCharacters } from 'node:util';
import { z } from 'zod';
import type { TestRun } from './types.js';

const result = z.object({
  status: z.string().optional(),
  errors: z.array(z.object({ message: z.string().optional() })).default([]),
});
const spec = z.object({
  title: z.string(),
  file: z.string(),
  tests: z.array(z.object({
    projectName: z.string().default(''),
    status: z.enum(['expected', 'unexpected', 'flaky', 'skipped']),
    results: z.array(result),
  })),
});
type Suite = { title: string; specs: z.infer<typeof spec>[]; suites: Suite[] };
const suite: z.ZodType<Suite> = z.lazy(() => z.object({
  title: z.string(),
  specs: z.array(spec).default([]),
  suites: z.array(suite).default([]),
}));
const report = z.object({ suites: z.array(suite) });

/** Converts one Playwright JSON report into a flat list of tests. Skipped tests are left out. */
export function parseReport(json: unknown): TestRun[] {
  const runs: TestRun[] = [];

  const visit = (node: Suite, parents: string[]) => {
    for (const s of node.specs) {
      for (const t of s.tests) {
        if (t.status === 'skipped') continue;
        runs.push({
          id: [t.projectName, s.file, ...parents, s.title].filter(Boolean).join(' > '),
          passed: t.status !== 'unexpected',
          // An expected failure (test.fail) is not a sign of instability.
          errors: t.status === 'expected' ? [] : t.results
            .filter((r) => r.status !== 'passed')
            .map((r) => stripVTControlCharacters(r.errors[0]?.message ?? `Test ended with status: ${r.status}`)),
        });
      }
    }
    for (const child of node.suites) visit(child, [...parents, child.title]);
  };

  // The top-level suite title is the file name, which each spec already carries.
  for (const top of report.parse(json).suites) visit(top, []);
  return runs;
}
