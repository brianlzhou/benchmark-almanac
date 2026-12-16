// Reference 26. Output tokens cover a complete run and include thinking.
// The importer’s tokens field is per task, so use a separate whole-run statistic.
import { costStudy } from '../lib/boards/anthropic-cost-study.ts';

const board = costStudy(
  'issue-triage-anthropic', 'set-budgets-and-output-caps',
  'Anthropic measured exact matches to manually assigned labels. Each result averages three runs of 20 issues.',
  [
    'issue-triage agent working through 20 real bug reports with screenshots from a public repository',
    'Answer-format measurement: What was measured: The 20-issue triage job from Trim input and context tokens , run on Claude Sonnet 5 with prompt caching on',
    'under three final-answer instructions, three runs per instruction.',
    'one structured line $0.49 USD 78% correct 4,400 output tokens two lines (original) $0.57 USD 80% correct 7,200 output tokens detailed memo $1.40 USD 85% correct 43,300 output tokens Same triage agent and model (Claude Sonnet 5)',
    'The two-line and one-line instructions ran on August 18, 2026, with max_tokens at 700, and the memo instruction on August 19, 2026, with max_tokens at 3,000. No response reached its cap.',
  ],
  [
    { model: 'Claude Sonnet 5', setting: 'One structured line', score: 78, cost: 0.49, metrics: { runTokens: 4400, outputCap: 700 }, trials: 3, date: '2026-08-18' },
    { model: 'Claude Sonnet 5', setting: 'Two lines', score: 80, cost: 0.57, metrics: { runTokens: 7200, outputCap: 700 }, trials: 3, date: '2026-08-18' },
    { model: 'Claude Sonnet 5', setting: 'Detailed memo', score: 85, cost: 1.40, metrics: { runTokens: 43300, outputCap: 3000 }, trials: 3, date: '2026-08-19' },
  ], 'run',
);
board.stats = {
  runTokens: { name: 'Output tokens per run', unit: 'tokens', better: 'lower', note: 'Mean output tokens across 20 issues, including thinking.' },
  outputCap: { name: 'Output limit per response', unit: 'tokens', note: 'No response reached the limit.' },
};
export default board;
