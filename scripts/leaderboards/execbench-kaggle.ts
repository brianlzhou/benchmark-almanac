// ExecBench executive function benchmark on Kaggle Benchmarks (akshatsparsh).
import { kaggleTasksBoard } from '../lib/boards/lb-w2-kaggle-tasks.ts';

export default kaggleTasksBoard({
  benchmark: 'execbench-kaggle',
  owner: 'akshatsparsh',
  slug: 'execbench',
  headline: 'Unweighted mean score (%) across all four executive function tasks for models with complete results.',
  tasks: [
    { task: 'Rule Switching Benchmark', key: 'ruleSwitching', label: 'Rule switching' },
    { task: 'Negative Constraint Benchmark', key: 'negativeConstraint', label: 'Negative constraint' },
    { task: 'Constrained Planning Benchmark', key: 'constrainedPlanning', label: 'Constrained planning' },
    { task: 'Stroop Interference Benchmark', key: 'stroopInterference', label: 'Stroop interference' },
  ],
  minRows: 10,
});
