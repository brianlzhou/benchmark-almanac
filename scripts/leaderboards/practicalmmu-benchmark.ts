// PracticalMMU multimodal benchmark on Kaggle Benchmarks (hanifnoerrofiq).
import { kaggleTasksBoard } from '../lib/boards/lb-w2-kaggle-tasks.ts';

export default kaggleTasksBoard({
  benchmark: 'practicalmmu-benchmark',
  owner: 'hanifnoerrofiq',
  slug: 'practicalmmu-benchmark',
  headline: 'Unweighted mean accuracy (%) across all three PracticalMMU visual reasoning tasks for models with complete results.',
  tasks: [
    { task: 'Graph Reasoning', key: 'graphReasoning', label: 'Graph reasoning' },
    { task: 'Ishihara Test', key: 'ishiharaTest', label: 'Ishihara test' },
    { task: 'Spot the Difference', key: 'spotTheDifference', label: 'Spot the difference' },
  ],
  minRows: 12,
});
