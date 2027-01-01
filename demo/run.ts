// Runs the demo suite three times and saves one Playwright JSON report per run.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

rmSync('reports', { recursive: true, force: true });
mkdirSync('reports');

for (const run of [1, 2, 3]) {
  const output = resolve(`reports/run-${run}.json`);
  console.log(`Demo run ${run} of 3`);
  // Test failures are expected here, so the exit code is not checked.
  spawnSync(process.execPath, ['node_modules/@playwright/test/cli.js', 'test', '-c', 'demo', '--reporter=json'], {
    stdio: ['ignore', 'ignore', 'inherit'],
    env: { ...process.env, DEMO_RUN: String(run), PLAYWRIGHT_JSON_OUTPUT_NAME: output },
  });
  if (!existsSync(output)) throw new Error('Playwright did not write a report. Run "npx playwright install chromium" first.');
}
