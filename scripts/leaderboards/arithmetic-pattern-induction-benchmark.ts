// Arithmetic Pattern Induction Benchmark (APIB) on Kaggle Benchmarks (enamcse).
import { kaggleTasksBoard } from '../lib/boards/lb-w2-kaggle-tasks.ts';

export default kaggleTasksBoard({
  benchmark: 'arithmetic-pattern-induction-benchmark',
  owner: 'enamcse',
  slug: 'apib',
  headline: 'Unweighted mean accuracy (%) across both sequence induction tasks for models with complete results.',
  tasks: [
    { task: 'sequence_guesser', key: 'sequenceGuesser', label: 'Sequence guesser' },
    { task: 'sequence_guesser_with_context_15_low', key: 'sequenceGuesserContext', label: 'Sequence guesser (15-step context)' },
  ],
  minRows: 30,
});
