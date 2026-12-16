// Reference 25. Later retests have a range for one model, so use the paired October 7 runs.
import { costStudy } from '../lib/boards/anthropic-cost-study.ts';

export default costStudy(
  'managed-agent-tasks-anthropic', 'upgrade-the-model',
  'Each model made five attempts on each of 79 tasks. Claude Sonnet 4.6 had to approve every item on the checklist.',
  [
    'Claude Managed Agents task set 25 Claude Haiku 4.5 to Claude Haiku 5.5 As served; medium on Claude Haiku 5.5 From 62% to 93% of attempts passed, one run per model From $0.041 USD to about $0.010 USD in token cost per attempt',
    'Claude Managed Agents task set: What was measured: An Anthropic-internal set of 79 scripted agent tasks in eight areas',
    'run as Claude Managed Agents sessions in which the test answers every tool call. Each task ran five times per model. Runs: The figures are from one run per model on October 7, 2026, graded that day.',
    'An attempt passed only if the grader, Claude Sonnet 4.6, grading once, marked every line of the task’s checklist as met',
  ],
  [
    { model: 'Claude Haiku 4.5', setting: 'Claude Managed Agents, as served', score: 62, trials: 5, date: '2026-10-07', cost: 0.041 },
    { model: 'Claude Haiku 5.5', setting: 'Claude Managed Agents, medium effort', score: 93, trials: 5, date: '2026-10-07' },
  ],
);
