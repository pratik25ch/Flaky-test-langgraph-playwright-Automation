import { Annotation, END, START, StateGraph } from '@langchain/langgraph';
import { classify } from './classify.js';
import { detect } from './detect.js';
import { parseReport } from './parse.js';
import { renderReport } from './report.js';
import type { Reviewer } from './reviewer.js';
import type { Finding, TestRun, TestSummary } from './types.js';

const State = Annotation.Root({
  rawReports: Annotation<unknown[]>,
  parsed: Annotation<TestRun[][]>,
  flaky: Annotation<TestSummary[]>,
  broken: Annotation<TestSummary[]>,
  findings: Annotation<Finding[]>({ reducer: (_, next) => next, default: () => [] }),
  notes: Annotation<string[]>({ reducer: (all, next) => [...all, ...next], default: () => [] }),
  markdown: Annotation<string>,
});

/** parse -> detect -> classify -> review (only with AI) -> report */
export function buildGraph(reviewer?: Reviewer) {
  return new StateGraph(State)
    .addNode('parseReports', (s) => ({ parsed: s.rawReports.map(parseReport) }))
    .addNode('detectFlaky', (s) => detect(s.parsed))
    .addNode('classifyCause', (s) => ({ findings: s.flaky.map(classify) }))
    .addNode('aiReview', async (s) => {
      try {
        const reviews = new Map((await reviewer!(s.findings)).map((r) => [r.index, r]));
        return {
          findings: s.findings.map((f, i): Finding => {
            const review = reviews.get(i);
            return review ? { ...f, cause: review.cause, suggestion: review.suggestion, source: 'ai' } : f;
          }),
        };
      } catch (error) {
        // The rule-based findings are still useful, so an AI failure must not fail the run.
        console.error('AI review failed:', error instanceof Error ? error.message : error);
        return { notes: ['AI review failed, so this report uses rules only.'] };
      }
    })
    .addNode('writeReport', (s) => ({
      markdown: renderReport({ reportCount: s.rawReports.length, findings: s.findings, broken: s.broken, notes: s.notes }),
    }))
    .addEdge(START, 'parseReports')
    .addEdge('parseReports', 'detectFlaky')
    .addConditionalEdges('detectFlaky', (s) => (s.flaky.length ? 'classifyCause' : 'writeReport'), ['classifyCause', 'writeReport'])
    .addConditionalEdges('classifyCause', () => (reviewer ? 'aiReview' : 'writeReport'), ['aiReview', 'writeReport'])
    .addEdge('aiReview', 'writeReport')
    .addEdge('writeReport', END)
    .compile();
}
