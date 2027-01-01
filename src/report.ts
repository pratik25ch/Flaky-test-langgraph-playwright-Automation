import type { Finding, TestSummary } from './types.js';

const cell = (text: string) => text.replace(/\s+/g, ' ').replaceAll('|', '\\|');

export function renderReport(input: {
  reportCount: number;
  findings: Finding[];
  broken: TestSummary[];
  notes: string[];
}): string {
  const { reportCount, findings, broken, notes } = input;
  const lines = [
    '# Flaky test report',
    '',
    `Runs analysed: ${reportCount}. Flaky tests: ${findings.length}. Tests failing in every run: ${broken.length}.`,
  ];
  if (findings.length) {
    lines.push('', '## Flaky', '', '| Test | Unstable runs | Likely cause | Suggested next step | Source |', '|---|---|---|---|---|');
    for (const f of findings) {
      lines.push(`| ${cell(f.id)} | ${f.unstableRuns} of ${f.runs} | ${f.cause} | ${cell(f.suggestion)} | ${f.source} |`);
    }
  }
  if (broken.length) {
    lines.push('', '## Failing in every run', '', 'These are not flaky. Fix the test or the product.', '');
    for (const b of broken) lines.push(`- ${cell(b.id)}`);
  }
  if (notes.length) lines.push('', '## Notes', '', ...notes.map((n) => `- ${n}`));
  return `${lines.join('\n')}\n`;
}
