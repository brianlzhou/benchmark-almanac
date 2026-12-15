// AttentionLens cognitive attention profiling benchmark on Kaggle Benchmarks (ultrazartrex).
import { kaggleTasksBoard } from '../lib/boards/lb-w2-kaggle-tasks.ts';

export default kaggleTasksBoard({
  benchmark: 'attentionlens',
  owner: 'ultrazartrex',
  slug: 'attentionlens-cognitive-attention-profiling-for-l',
  headline: 'Unweighted mean score (%) across the three numerically scored AttentionLens tasks for models with complete results.',
  tasks: [
    { task: 'attentionlens_selective_attention', key: 'selectiveAttention', label: 'Selective attention' },
    { task: 'attentionlens_vigilance_decrement', key: 'vigilanceDecrement', label: 'Vigilance decrement' },
    { task: 'attentionlens_attentional_capture', key: 'attentionalCapture', label: 'Attentional capture' },
  ],
  minRows: 15,
});
