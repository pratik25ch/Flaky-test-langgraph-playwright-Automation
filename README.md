# Flaky Test Detector with LangGraph and Playwright

Reads Playwright JSON reports from several runs, separates flaky tests from broken ones, and suggests a likely cause and next step for each flaky test.

## How it works

```mermaid
flowchart LR
  A[Parse reports] --> B[Detect flaky tests]
  B -->|none found| E[Write report]
  B -->|found| C[Classify cause with rules]
  C -->|no API key| E
  C -->|API key set| D[AI review]
  D --> E
```

- **Flaky:** the test passed at least once and failed at least once, across runs or retries.
- **Broken:** the test failed in every run. It is listed separately.
- **Cause:** timing, network, locator, data or state, or unknown.

LangGraph controls the path. Rules always run first. The AI step is optional, and if it fails the report keeps the rule results.

## Try the demo

Requires Node.js 22.

```bash
npm ci
npx playwright install chromium
npm run demo
```

The demo runs a small suite three times. Its failures are simulated on purpose, so the result is the same each time.

## Use it on your own tests

Save one JSON report per run in a folder:

```bash
PLAYWRIGHT_JSON_OUTPUT_NAME=reports/run-1.json npx playwright test --reporter=json
```

Then analyse the folder:

```bash
npm run analyze -- reports
```

Results are written to `output/flaky-report.md` and `output/flaky-tests.json`. Add `--fail-on-flaky` to fail a CI job when flaky tests are found.

## Optional AI review

Set `ANTHROPIC_API_KEY` as an environment variable. Set `ANTHROPIC_MODEL` to change the model. Test names and error messages are then sent to Anthropic, so check that they contain nothing confidential.

## Limits

- Causes are suggestions based on error messages, not proof.
- A test needs several runs, or retries, before flakiness can be seen.
- Renaming or moving a test makes it count as a new test.
