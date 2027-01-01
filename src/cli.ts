import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { buildGraph } from './graph.js';
import { createReviewer } from './reviewer.js';

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { 'fail-on-flaky': { type: 'boolean', default: false } },
});
const folder = positionals[0] ?? 'reports';

const files = (await readdir(folder).catch(() => [])).filter((f) => f.endsWith('.json')).sort();
if (files.length === 0) {
  console.error(`No Playwright JSON reports found in "${folder}". Run "npm run demo" to see an example.`);
  process.exit(1);
}

const rawReports = await Promise.all(files.map(async (f) => JSON.parse(await readFile(join(folder, f), 'utf8'))));
const { markdown, findings } = await buildGraph(createReviewer()).invoke({ rawReports });

await mkdir('output', { recursive: true });
await writeFile('output/flaky-report.md', markdown);
await writeFile('output/flaky-tests.json', `${JSON.stringify(findings, null, 2)}\n`);
console.log(markdown);
if (values['fail-on-flaky'] && findings.length) process.exitCode = 1;
