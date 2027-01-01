import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classify } from '../src/classify.js';
import { buildGraph } from '../src/graph.js';

type Status = 'expected' | 'unexpected' | 'flaky' | 'skipped';

const report = (status: Status, messages: string[] = []) => ({
  suites: [{
    title: 'cart.spec.ts',
    specs: [],
    suites: [{
      title: 'Cart',
      specs: [{
        title: 'adds item',
        file: 'cart.spec.ts',
        tests: [{
          projectName: 'chromium',
          status,
          results: [
            ...messages.map((message) => ({ status: 'failed', errors: [{ message }] })),
            ...(status === 'unexpected' ? [] : [{ status: 'passed', errors: [] }]),
          ],
        }],
      }],
    }],
  }],
});

test('a pass and a fail across runs is flaky', async () => {
  const out = await buildGraph().invoke({
    rawReports: [report('expected'), report('unexpected', ['Timeout 30000ms exceeded'])],
  });
  assert.equal(out.findings.length, 1);
  assert.equal(out.findings[0].id, 'chromium > cart.spec.ts > Cart > adds item');
  assert.equal(out.findings[0].cause, 'timing');
  assert.equal(out.findings[0].unstableRuns, 1);
});

test('a pass on retry in a single run is flaky', async () => {
  const out = await buildGraph().invoke({ rawReports: [report('flaky', ['net::ERR_CONNECTION_RESET'])] });
  assert.equal(out.findings[0].cause, 'network');
});

test('a test that always fails is broken, not flaky', async () => {
  const bad = report('unexpected', ['expect(received).toBe(expected)']);
  const out = await buildGraph().invoke({ rawReports: [bad, bad] });
  assert.equal(out.findings.length, 0);
  assert.equal(out.broken.length, 1);
});

test('stable and skipped tests are not reported', async () => {
  const out = await buildGraph().invoke({ rawReports: [report('expected'), report('skipped')] });
  assert.equal(out.findings.length + out.broken.length, 0);
});

test('strict mode errors are classified as locator problems', () => {
  const finding = classify({ id: 'a', runs: 2, unstableRuns: 1, errors: ['strict mode violation, timeout 5000ms'] });
  assert.equal(finding.cause, 'locator');
});

test('a wrong value is a data problem even when the error mentions a timeout', () => {
  const error = (received: string) => `expect(locator).toHaveText(expected) failed\n\nExpected: "1"\nReceived: ${received}\nTimeout: 500ms`;
  const causeOf = (message: string) => classify({ id: 'a', runs: 2, unstableRuns: 1, errors: [message] }).cause;
  assert.equal(causeOf(error('"2"')), 'data-or-state');
  assert.equal(causeOf(error('<element(s) not found>')), 'timing');
});

test('AI review replaces the rule result', async () => {
  const graph = buildGraph(async () => [{ index: 0, cause: 'data-or-state', suggestion: 'Reset the cart.' }]);
  const out = await graph.invoke({ rawReports: [report('flaky', ['Timeout'])] });
  assert.equal(out.findings[0].source, 'ai');
  assert.match(out.markdown, /Reset the cart\./);
});

test('rule results are kept when AI review fails', async (t) => {
  t.mock.method(console, 'error', () => {});
  const graph = buildGraph(async () => { throw new Error('rate limited'); });
  const out = await graph.invoke({ rawReports: [report('flaky', ['Timeout'])] });
  assert.equal(out.findings[0].source, 'rules');
  assert.match(out.markdown, /AI review failed/);
});

test('invalid reports are rejected', async () => {
  await assert.rejects(buildGraph().invoke({ rawReports: [{ nope: true }] }));
});
