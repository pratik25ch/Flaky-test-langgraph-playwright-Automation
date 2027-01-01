export type Cause = 'timing' | 'network' | 'locator' | 'data-or-state' | 'unknown';

/** One test in one Playwright run, including its retries. */
export type TestRun = {
  id: string;
  passed: boolean;
  /** Error messages from every failed attempt, including attempts that later passed on retry. */
  errors: string[];
};

export type TestSummary = {
  id: string;
  runs: number;
  /** Runs in which at least one attempt failed. */
  unstableRuns: number;
  errors: string[];
};

export type Finding = TestSummary & {
  cause: Cause;
  suggestion: string;
  source: 'rules' | 'ai';
};
