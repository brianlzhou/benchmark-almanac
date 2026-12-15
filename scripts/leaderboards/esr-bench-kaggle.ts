// ESR-Bench strategic reasoning benchmark on Kaggle Benchmarks (annajsims).
import { kaggleTasksBoard } from '../lib/boards/lb-w2-kaggle-tasks.ts';

export default kaggleTasksBoard({
  benchmark: 'esr-bench-kaggle',
  owner: 'annajsims',
  slug: 'esr-bench',
  headline: 'Unweighted mean accuracy (%) across both strategic reasoning tasks for models with complete results.',
  tasks: [
    { task: 'esr_task1_strategic_action_selection', key: 'strategicAction', label: 'Strategic action selection' },
    { task: 'esr_task2_belief_tracking', key: 'beliefTracking', label: 'Belief tracking' },
  ],
  minRows: 20,
});
