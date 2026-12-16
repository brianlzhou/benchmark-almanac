// Reference 15 gives the percentage behind the chart's rounded label of 7 correct.
// The chart prices a whole 25-question run. No numeric Opus result is supplied.
import { costStudy } from '../lib/boards/anthropic-cost-study.ts';

export default costStudy(
  'data-file-questions-anthropic', 'keep-data-files-out-of-the-prompt',
  'Anthropic compared exact answers with pandas across three runs of 25 questions. Costs cover one complete run.',
  [
    'Data-file question set: An Anthropic-constructed set of 25 aggregate questions over a 1,862-row slice of a public liquor-sales CSV, with ground truth computed by pandas and exact-match grading, run on Claude Sonnet 5 and Claude Opus 5 with thinking disabled',
    'a 4,000-token output cap, and no prompt caching, three runs per configuration, run August 19, 2026.',
    'three Claude Sonnet 5 runs answered 6, 7, and 7 of the 25 questions correctly',
    'mean, 6.67, to the nearest question, and the chart’s point is drawn at the mean, 26.7%.',
    'file uploaded, code execution $0.40 USD per run, 25 of 25 correct CSV pasted in the prompt $5.01 USD per run, 7 of 25 correct Claude Sonnet 5',
    'Uploaded, with code execution, it answered all 25',
  ],
  [
    { model: 'Claude Sonnet 5', setting: 'CSV upload with code execution', score: 100, cost: 0.40, trials: 3, date: '2026-08-19' },
    { model: 'Claude Sonnet 5', setting: 'CSV in the prompt', score: 26.7, cost: 5.01, trials: 3, date: '2026-08-19' },
  ], 'run',
);
